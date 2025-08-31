// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "./OutcomeToken.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title TaskMarket
 * @dev Core contract that manages a single freelance task with prediction market mechanics
 * @dev Implements futarchy-based price discovery through an AMM for SUCCESS/FAILURE tokens
 */
contract TaskMarket {
    // Task States
    enum State { Open, WorkInProgress, Submitted, Resolved }
    
    // Core State Variables
    State public currentState;
    address public client;
    address public freelancer;
    address public resolver;
    string public description;
    string public requirements; // Criterios de aceptación del trabajo
    string public deliverables; // Entregables esperados
    string public workSubmission; // URL o descripción del trabajo entregado
    bool public wasSuccessful;
    
    // Reward System
    address public rewardToken; // e.g., USDC address
    uint256 public rewardAmount;
    
    // AMM State - Outcome Tokens
    OutcomeToken public successToken;
    OutcomeToken public failureToken;
    
    // AMM State - Liquidity Pools
    uint256 public successPool; // Balance of rewardToken backing success tokens
    uint256 public failurePool; // Balance of rewardToken backing failure tokens
    
    // Enhanced AMM constants inspired by Polymarket
    uint256 private constant LIQUIDITY_SCALE_FACTOR = 1; // Reducido de 2x a 1x para pools más pequeños
    uint256 private constant MIN_TRADE_SIZE = 1 * 10**6; // 1 TUSDC minimum trade
    uint256 private constant MAX_PRICE_PERCENT = 99; // 99% maximum price (prevents infinity)
    uint256 private constant MIN_PRICE_PERCENT = 1;  // 1% minimum price
    uint256 private constant PRECISION = 10**18; // High precision for calculations
    
    // Trading fees para ingresos del protocolo
    uint256 private constant TRADING_FEE = 30; // 0.3% (30 basis points)
    uint256 private constant FEE_DENOMINATOR = 10000;
    
    // Treasury para fees recolectados
    address public treasury;
    
    // Share tracking for proper redemption (similar to Polymarket)
    uint256 public totalSuccessShares;
    uint256 public totalFailureShares;
    mapping(address => uint256) public userSuccessShares;
    mapping(address => uint256) public userFailureShares;
    
    // Events
    event TaskCreated(address indexed client, string description, uint256 rewardAmount);
    event TaskAccepted(address indexed freelancer);
    event WorkSubmitted(address indexed freelancer, string workUrl);
    event TaskResolved(bool wasSuccessful, address indexed winner);
    event MarketFunded(address indexed client, uint256 amount);
    event TokensPurchased(address indexed buyer, bool isSuccess, uint256 amountSpent, uint256 tokensReceived);
    event TokensSold(address indexed seller, bool isSuccess, uint256 tokensSold, uint256 amountReceived);
    event WinningsRedeemed(address indexed user, uint256 amount);
    event TradingFeeCollected(uint256 feeAmount);
    
    modifier onlyClient() {
        require(msg.sender == client, "TaskMarket: Only client can call this function");
        _;
    }
    
    modifier onlyFreelancer() {
        require(msg.sender == freelancer, "TaskMarket: Only freelancer can call this function");
        _;
    }
    
    modifier onlyResolver() {
        require(msg.sender == resolver, "TaskMarket: Only resolver can call this function");
        _;
    }
    
    modifier inState(State _state) {
        require(currentState == _state, "TaskMarket: Invalid state for this operation");
        _;
    }
    
    /**
     * @dev Constructor creates a new task market
     * @param _client Address of the client who created the task
     * @param _description Task description
     * @param _requirements Acceptance criteria for the task
     * @param _deliverables Expected deliverables
     * @param _resolver Address that can resolve the task outcome
     * @param _rewardToken ERC20 token used for rewards (e.g., USDC)
     * @param _rewardAmount Amount of reward tokens for task completion
     */
    constructor(
        address _client,
        string memory _description,
        string memory _requirements,
        string memory _deliverables,
        address _resolver,
        address _rewardToken,
        uint256 _rewardAmount
    ) {
        require(_client != address(0), "TaskMarket: Invalid client address");
        require(_resolver != address(0), "TaskMarket: Invalid resolver address");
        require(_rewardToken != address(0), "TaskMarket: Invalid reward token address");
        require(_rewardAmount > 0, "TaskMarket: Reward amount must be positive");
        
        client = _client;
        description = _description;
        requirements = _requirements;
        deliverables = _deliverables;
        resolver = _resolver;
        rewardToken = _rewardToken;
        rewardAmount = _rewardAmount;
        currentState = State.Open;
        treasury = _client; // Por ahora, el client es el treasury
        
        // Deploy outcome tokens
        successToken = new OutcomeToken(
            string(abi.encodePacked("SUCCESS: ", _description)),
            "SUCCESS",
            address(this)
        );
        
        failureToken = new OutcomeToken(
            string(abi.encodePacked("FAILURE: ", _description)),
            "FAILURE", 
            address(this)
        );
        
        // Initialize AMM pools with virtual liquidity (50/50 split)
        uint256 virtualLiquidity = _rewardAmount * LIQUIDITY_SCALE_FACTOR; successPool = virtualLiquidity / 2;
        failurePool = virtualLiquidity / 2;
        
        // Initialize share tracking
        totalSuccessShares = 0;
        totalFailureShares = 0;
        
        emit TaskCreated(client, _description, _rewardAmount);
    }
    
    /**
     * @dev Client funds the market by transferring reward tokens to this contract
     */
    function fundMarket() external onlyClient inState(State.Open) {
        require(_transferFrom(rewardToken, msg.sender, address(this), rewardAmount), 
                "TaskMarket: Failed to transfer reward tokens");
        
        emit MarketFunded(msg.sender, rewardAmount);
    }
    
    /**
     * @dev Allows a freelancer to accept and start working on the task
     */
    function acceptTask() external inState(State.Open) {
        require(freelancer == address(0), "TaskMarket: Task already accepted");
        require(msg.sender != client, "TaskMarket: Client cannot accept their own task");
        
        freelancer = msg.sender;
        currentState = State.WorkInProgress;
        
        emit TaskAccepted(msg.sender);
    }
    
    /**
     * @dev Freelancer submits completed work
     * @param _workUrl URL or description of the completed work
     */
    function submitWork(string memory _workUrl) external onlyFreelancer inState(State.WorkInProgress) {
        require(bytes(_workUrl).length > 0, "TaskMarket: Work URL cannot be empty");
        workSubmission = _workUrl;
        currentState = State.Submitted;
        emit WorkSubmitted(msg.sender, _workUrl);
    }
    
    /**
     * @dev Resolver determines if the task was completed successfully
     * @param _wasSuccessful Whether the task was completed successfully
     */
    function resolveMarket(bool _wasSuccessful) external onlyResolver inState(State.Submitted) {
        wasSuccessful = _wasSuccessful;
        currentState = State.Resolved;
        
        // Pay out the reward
        address winner = _wasSuccessful ? freelancer : client;
        require(_transfer(rewardToken, winner, rewardAmount), 
                "TaskMarket: Failed to transfer reward");
        
        emit TaskResolved(_wasSuccessful, winner);
    }
    
    /**
     * @dev Buy SUCCESS tokens using reward tokens (Enhanced AMM with fees)
     * @param amountToSpend Amount of reward tokens to spend
     */
    function buySuccess(uint256 amountToSpend) external inState(State.WorkInProgress) {
        require(amountToSpend >= MIN_TRADE_SIZE, "TaskMarket: Amount too small");
        
        // Calculate trading fee
        uint256 fee = _calculateFee(amountToSpend);
        uint256 amountForTrading = amountToSpend - fee;
        
        // Calculate shares to mint using enhanced AMM
        uint256 sharesToMint = _calculateSharesToBuy(amountForTrading, true);
        require(sharesToMint > 0, "TaskMarket: No shares to mint");
        
        // Transfer payment from user (including fee)
        require(_transferFrom(rewardToken, msg.sender, address(this), amountToSpend),
                "TaskMarket: Failed to transfer payment");
        
        // Send fee to treasury
        if (fee > 0) {
            require(_transfer(rewardToken, treasury, fee), "TaskMarket: Failed to transfer fee");
        }
        
        // Update AMM state (only with amount after fees)
        successPool += amountForTrading;
        
        // Update share tracking
        totalSuccessShares += sharesToMint;
        userSuccessShares[msg.sender] += sharesToMint;
        
        // Mint outcome tokens (1:1 with shares for compatibility)
        successToken.mint(msg.sender, sharesToMint);
        
        emit TokensPurchased(msg.sender, true, amountToSpend, sharesToMint);
        emit TradingFeeCollected(fee);
    }
    
    /**
     * @dev Buy FAILURE tokens using reward tokens (Enhanced AMM with fees)
     * @param amountToSpend Amount of reward tokens to spend
     */
    function buyFailure(uint256 amountToSpend) external inState(State.WorkInProgress) {
        require(amountToSpend >= MIN_TRADE_SIZE, "TaskMarket: Amount too small");
        
        // Calculate trading fee
        uint256 fee = _calculateFee(amountToSpend);
        uint256 amountForTrading = amountToSpend - fee;
        
        // Calculate shares to mint using enhanced AMM
        uint256 sharesToMint = _calculateSharesToBuy(amountForTrading, false);
        require(sharesToMint > 0, "TaskMarket: No shares to mint");
        
        // Transfer payment from user (including fee)
        require(_transferFrom(rewardToken, msg.sender, address(this), amountToSpend),
                "TaskMarket: Failed to transfer payment");
        
        // Send fee to treasury
        if (fee > 0) {
            require(_transfer(rewardToken, treasury, fee), "TaskMarket: Failed to transfer fee");
        }
        
        // Update AMM state (only with amount after fees)
        failurePool += amountForTrading;
        
        // Update share tracking
        totalFailureShares += sharesToMint;
        userFailureShares[msg.sender] += sharesToMint;
        
        // Mint outcome tokens (1:1 with shares for compatibility)
        failureToken.mint(msg.sender, sharesToMint);
        
        emit TokensPurchased(msg.sender, false, amountToSpend, sharesToMint);
        emit TradingFeeCollected(fee);
    }
    
    /**
     * @dev Sell SUCCESS tokens back to the market (with fees)
     * @param tokensToSell Amount of SUCCESS tokens to sell
     */
    function sellSuccess(uint256 tokensToSell) external inState(State.WorkInProgress) {
        require(tokensToSell > 0, "TaskMarket: Amount must be positive");
        require(successToken.balanceOf(msg.sender) >= tokensToSell, "TaskMarket: Insufficient balance");
        
        // Calculate payout using AMM formula
        uint256 grossPayout = _calculateTokenSellPrice(tokensToSell, true);
        require(grossPayout > 0, "TaskMarket: No payout available");
        
        // Calculate trading fee
        uint256 fee = _calculateFee(grossPayout);
        uint256 netPayout = grossPayout - fee;
        
        // Burn the tokens
        successToken.burn(msg.sender, tokensToSell);
        
        // Update pool state using AMM formula
        uint256 k = successPool * failurePool;
        successPool -= grossPayout;
        failurePool = k / successPool;
        
        // Send fee to treasury
        if (fee > 0) {
            require(_transfer(rewardToken, treasury, fee), "TaskMarket: Failed to transfer fee");
        }
        
        // Transfer net payout to seller
        require(_transfer(rewardToken, msg.sender, netPayout), 
                "TaskMarket: Failed to transfer payout");
        
        emit TokensSold(msg.sender, true, tokensToSell, netPayout);
        emit TradingFeeCollected(fee);
    }
    
    /**
     * @dev Sell FAILURE tokens back to the market (with fees)
     * @param tokensToSell Amount of FAILURE tokens to sell
     */
    function sellFailure(uint256 tokensToSell) external inState(State.WorkInProgress) {
        require(tokensToSell > 0, "TaskMarket: Amount must be positive");
        require(failureToken.balanceOf(msg.sender) >= tokensToSell, "TaskMarket: Insufficient balance");
        
        // Calculate payout using AMM formula
        uint256 grossPayout = _calculateTokenSellPrice(tokensToSell, false);
        require(grossPayout > 0, "TaskMarket: No payout available");
        
        // Calculate trading fee
        uint256 fee = _calculateFee(grossPayout);
        uint256 netPayout = grossPayout - fee;
        
        // Burn the tokens
        failureToken.burn(msg.sender, tokensToSell);
        
        // Update pool state using AMM formula
        uint256 k = successPool * failurePool;
        failurePool -= grossPayout;
        successPool = k / failurePool;
        
        // Send fee to treasury
        if (fee > 0) {
            require(_transfer(rewardToken, treasury, fee), "TaskMarket: Failed to transfer fee");
        }
        
        // Transfer net payout to seller
        require(_transfer(rewardToken, msg.sender, netPayout), 
                "TaskMarket: Failed to transfer payout");
        
        emit TokensSold(msg.sender, false, tokensToSell, netPayout);
        emit TradingFeeCollected(fee);
    }
    
    /**
     * @dev Redeem winning tokens for reward tokens after market resolution (Enhanced)
     */
    function redeemWinnings() external inState(State.Resolved) {
        uint256 userShares = 0;
        uint256 totalWinningShares = 0;
        
        if (wasSuccessful) {
            // SUCCESS tokens are winners
            userShares = userSuccessShares[msg.sender];
            totalWinningShares = totalSuccessShares;
            
            if (userShares > 0) {
                // Clear user's shares
                userSuccessShares[msg.sender] = 0;
                // Burn the tokens
                successToken.burn(msg.sender, userShares);
            }
        } else {
            // FAILURE tokens are winners
            userShares = userFailureShares[msg.sender];
            totalWinningShares = totalFailureShares;
            
            if (userShares > 0) {
                // Clear user's shares
                userFailureShares[msg.sender] = 0;
                // Burn the tokens
                failureToken.burn(msg.sender, userShares);
            }
        }
        
        require(userShares > 0, "TaskMarket: No winnings to redeem");
        require(totalWinningShares > 0, "TaskMarket: No winning shares exist");
        
        // Calculate payout: user's share of the actual contract balance
        // Each winning token is worth their proportional share of the total balance
        uint256 contractBalance = IERC20(rewardToken).balanceOf(address(this));
        uint256 redeemableAmount = (userShares * contractBalance) / totalWinningShares;
        
        require(redeemableAmount > 0, "TaskMarket: No payout available");
        require(_transfer(rewardToken, msg.sender, redeemableAmount),
                "TaskMarket: Failed to transfer winnings");
        
        emit WinningsRedeemed(msg.sender, redeemableAmount);
    }
    
    /**
     * @dev Get current market price of SUCCESS tokens (Enhanced)
     * @return price Price as percentage (1-99%)
     */
    function getSuccessPrice() external view returns (uint256 price) {
        uint256 totalPool = successPool + failurePool;
        if (totalPool == 0) return 50; // 50% if no trading has occurred
        
        uint256 rawPrice = (successPool * 100) / totalPool;
        
        // Enforce price bounds to prevent extreme values
        if (rawPrice < MIN_PRICE_PERCENT) return MIN_PRICE_PERCENT;
        if (rawPrice > MAX_PRICE_PERCENT) return MAX_PRICE_PERCENT;
        
        return rawPrice;
    }
    
    /**
     * @dev Get current market price of FAILURE tokens (Enhanced)
     * @return price Price as percentage (1-99%)
     */
    function getFailurePrice() external view returns (uint256 price) {
        uint256 totalPool = successPool + failurePool;
        if (totalPool == 0) return 50; // 50% if no trading has occurred
        
        uint256 rawPrice = (failurePool * 100) / totalPool;
        
        // Enforce price bounds to prevent extreme values
        if (rawPrice < MIN_PRICE_PERCENT) return MIN_PRICE_PERCENT;
        if (rawPrice > MAX_PRICE_PERCENT) return MAX_PRICE_PERCENT;
        
        return rawPrice;
    }
    
    /**
     * @dev Get user's shares and potential winnings
     * @param user User address
     * @return successShares User's SUCCESS shares
     * @return failureShares User's FAILURE shares
     * @return potentialSuccessWinnings Potential winnings if SUCCESS wins
     * @return potentialFailureWinnings Potential winnings if FAILURE wins
     */
    function getUserPosition(address user) external view returns (
        uint256 successShares,
        uint256 failureShares, 
        uint256 potentialSuccessWinnings,
        uint256 potentialFailureWinnings
    ) {
        successShares = userSuccessShares[user];
        failureShares = userFailureShares[user];
        
        // Calculate potential winnings based on current contract balance
        uint256 contractBalance = IERC20(rewardToken).balanceOf(address(this));
        potentialSuccessWinnings = totalSuccessShares > 0 ? 
            (successShares * contractBalance) / totalSuccessShares : 0;
            
        potentialFailureWinnings = totalFailureShares > 0 ? 
            (failureShares * contractBalance) / totalFailureShares : 0;
    }
    
    /**
     * @dev Get market statistics
     * @return totalVolume Total trading volume
     * @return successVolume SUCCESS side volume  
     * @return failureVolume FAILURE side volume
     * @return totalTraders Total number of positions
     */
    function getMarketStats() external view returns (
        uint256 totalVolume,
        uint256 successVolume,
        uint256 failureVolume,
        uint256 totalTraders
    ) {
        totalVolume = successPool + failurePool;
        successVolume = successPool;
        failureVolume = failurePool;
        totalTraders = totalSuccessShares + totalFailureShares; // Simplified metric
    }
    
    /**
     * @dev Calculate how many shares would be minted for a given spend amount (Enhanced with fees)
     * @param amountToSpend Amount of reward tokens to spend
     * @param isSuccess Whether buying SUCCESS (true) or FAILURE (false) tokens
     * @return sharesToMint Number of shares that would be minted
     */
    function calculateTokensToMint(uint256 amountToSpend, bool isSuccess) 
        external view returns (uint256 sharesToMint) {
        uint256 fee = _calculateFee(amountToSpend);
        uint256 amountForTrading = amountToSpend - fee;
        return _calculateSharesToBuy(amountForTrading, isSuccess);
    }
    
    /**
     * @dev Calculate sell price for tokens (with fees)
     * @param tokensToSell Amount of tokens to sell
     * @param isSuccess Whether selling SUCCESS or FAILURE tokens
     * @return netPayout Amount of reward tokens to receive (after fees)
     */
    function calculateTokenSellPrice(uint256 tokensToSell, bool isSuccess) 
        external view returns (uint256 netPayout) {
        uint256 grossPayout = _calculateTokenSellPrice(tokensToSell, isSuccess);
        uint256 fee = _calculateFee(grossPayout);
        return grossPayout - fee;
    }
    
    /**
     * @dev Internal function to calculate sell price
     * @param tokensToSell Amount of tokens to sell
     * @param isSuccess Whether selling SUCCESS or FAILURE tokens
     * @return payout Amount of reward tokens to receive
     */
    function _calculateTokenSellPrice(uint256 tokensToSell, bool isSuccess)
        internal view returns (uint256 payout) {
        
        if (isSuccess) {
            // When selling SUCCESS tokens, we decrease successPool and increase failurePool
            // k = successPool * failurePool must remain constant
            // newFailurePool = failurePool + tokensToSell (tokens are re-added to opposite pool)
            // newSuccessPool = k / newFailurePool
            // payout = successPool - newSuccessPool
            
            uint256 k = successPool * failurePool;
            uint256 newFailurePool = failurePool + tokensToSell;
            uint256 newSuccessPool = k / newFailurePool;
            
            payout = successPool > newSuccessPool ? successPool - newSuccessPool : 0;
        } else {
            // Similar logic for FAILURE tokens
            uint256 k = successPool * failurePool;
            uint256 newSuccessPool = successPool + tokensToSell;
            uint256 newFailurePool = k / newSuccessPool;
            
            payout = failurePool > newFailurePool ? failurePool - newFailurePool : 0;
        }
        
        return payout;
    }
    
    /**
     * @dev Enhanced AMM calculation for shares to buy (inspired by Polymarket)
     * @param amountToSpend Amount of reward tokens to spend
     * @param isSuccess Whether buying SUCCESS or FAILURE tokens
     * @return sharesToMint Number of shares to mint
     */
    function _calculateSharesToBuy(uint256 amountToSpend, bool isSuccess) 
        internal view returns (uint256 sharesToMint) {
        
        // CORREGIDO: AMM realista similar a Polymarket
        if (isSuccess) {
            // Buying SUCCESS tokens increases successPool
            uint256 k = successPool * failurePool;
            uint256 newSuccessPool = successPool + amountToSpend;
            uint256 newFailurePool = k / newSuccessPool;
            // Tokens minted = decrease in failure pool (which becomes available for trading)
            sharesToMint = failurePool > newFailurePool ? failurePool - newFailurePool : 0;
        } else {
            // Buying FAILURE tokens increases failurePool
            uint256 k = successPool * failurePool;
            uint256 newFailurePool = failurePool + amountToSpend;
            uint256 newSuccessPool = k / newFailurePool;
            // Tokens minted = decrease in success pool (which becomes available for trading)
            sharesToMint = successPool > newSuccessPool ? successPool - newSuccessPool : 0;
        }
        
        // Ensure minimum tokens
        if (sharesToMint == 0 && amountToSpend > 0) {
            sharesToMint = 10**12; // Minimum 1 token for any non-zero investment
        }
        
        return sharesToMint;
    }
    
    /**
     * @dev Calculate potential winnings for a user (view function)
     * @param user User address
     * @return potentialWinnings Amount user could claim if their side wins
     */
    function calculatePotentialWinnings(address user) external view returns (uint256 potentialWinnings) {
        uint256 totalTradingPool = successPool + failurePool;
        
        // Calculate for both scenarios
        uint256 successWinnings = 0;
        uint256 failureWinnings = 0;
        
        if (totalSuccessShares > 0) {
            successWinnings = (userSuccessShares[user] * totalTradingPool) / totalSuccessShares;
        }
        
        if (totalFailureShares > 0) {
            failureWinnings = (userFailureShares[user] * totalTradingPool) / totalFailureShares;
        }
        
        // Return the maximum potential winnings
        return successWinnings > failureWinnings ? successWinnings : failureWinnings;
    }
    
    /**
     * @dev Internal function to safely transfer ERC20 tokens
     * @param token Token contract address
     * @param to Recipient address
     * @param amount Amount to transfer
     */
    function _transfer(address token, address to, uint256 amount) internal returns (bool) {
        // Using low-level call to handle tokens that don't return bool
        (bool success, bytes memory data) = token.call(
            abi.encodeWithSignature("transfer(address,uint256)", to, amount)
        );
        return success && (data.length == 0 || abi.decode(data, (bool)));
    }
    
    /**
     * @dev Calculate trading fee for a given amount
     * @param amount Amount to calculate fee for
     * @return fee Calculated fee amount
     */
    function _calculateFee(uint256 amount) internal pure returns (uint256 fee) {
        return (amount * TRADING_FEE) / FEE_DENOMINATOR;
    }
    
    /**
     * @dev Internal function to safely transferFrom ERC20 tokens
     * @param token Token contract address
     * @param from Source address
     * @param to Destination address
     * @param amount Amount to transfer
     */
    function _transferFrom(address token, address from, address to, uint256 amount) 
        internal returns (bool) {
        // Using low-level call to handle tokens that don't return bool
        (bool success, bytes memory data) = token.call(
            abi.encodeWithSignature("transferFrom(address,address,uint256)", from, to, amount)
        );
        
        // Debug: revert if transfer fails
        if (!success) {
            revert("TaskMarket: Transfer failed");
        }
        
        return success && (data.length == 0 || abi.decode(data, (bool)));
    }
}
