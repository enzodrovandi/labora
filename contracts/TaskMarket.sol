// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "./OutcomeToken.sol";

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
    uint256 private constant VIRTUAL_LIQUIDITY = 100000 * 10**6; // 100,000 TUSDC virtual liquidity for stability
    uint256 private constant MIN_TRADE_SIZE = 1 * 10**6; // 1 TUSDC minimum trade
    uint256 private constant MAX_PRICE_PERCENT = 99; // 99% maximum price (prevents infinity)
    uint256 private constant MIN_PRICE_PERCENT = 1;  // 1% minimum price
    uint256 private constant PRECISION = 10**18; // High precision for calculations
    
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
        successPool = VIRTUAL_LIQUIDITY / 2;
        failurePool = VIRTUAL_LIQUIDITY / 2;
        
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
     * @dev Buy SUCCESS tokens using reward tokens (Enhanced AMM)
     * @param amountToSpend Amount of reward tokens to spend
     */
    function buySuccess(uint256 amountToSpend) external inState(State.WorkInProgress) {
        require(amountToSpend >= MIN_TRADE_SIZE, "TaskMarket: Amount too small");
        
        // Calculate shares to mint using enhanced AMM
        uint256 sharesToMint = _calculateSharesToBuy(amountToSpend, true);
        require(sharesToMint > 0, "TaskMarket: No shares to mint");
        
        // Transfer payment from user
        require(_transferFrom(rewardToken, msg.sender, address(this), amountToSpend),
                "TaskMarket: Failed to transfer payment");
        
        // Update AMM state
        successPool += amountToSpend;
        
        // Update share tracking
        totalSuccessShares += sharesToMint;
        userSuccessShares[msg.sender] += sharesToMint;
        
        // Mint outcome tokens (1:1 with shares for compatibility)
        successToken.mint(msg.sender, sharesToMint);
        
        emit TokensPurchased(msg.sender, true, amountToSpend, sharesToMint);
    }
    
    /**
     * @dev Buy FAILURE tokens using reward tokens (Enhanced AMM)
     * @param amountToSpend Amount of reward tokens to spend
     */
    function buyFailure(uint256 amountToSpend) external inState(State.WorkInProgress) {
        require(amountToSpend >= MIN_TRADE_SIZE, "TaskMarket: Amount too small");
        
        // Calculate shares to mint using enhanced AMM
        uint256 sharesToMint = _calculateSharesToBuy(amountToSpend, false);
        require(sharesToMint > 0, "TaskMarket: No shares to mint");
        
        // Transfer payment from user
        require(_transferFrom(rewardToken, msg.sender, address(this), amountToSpend),
                "TaskMarket: Failed to transfer payment");
        
        // Update AMM state
        failurePool += amountToSpend;
        
        // Update share tracking
        totalFailureShares += sharesToMint;
        userFailureShares[msg.sender] += sharesToMint;
        
        // Mint outcome tokens (1:1 with shares for compatibility)
        failureToken.mint(msg.sender, sharesToMint);
        
        emit TokensPurchased(msg.sender, false, amountToSpend, sharesToMint);
    }
    
    /**
     * @dev Sell SUCCESS tokens back to the market
     * @param tokensToSell Amount of SUCCESS tokens to sell
     */
    function sellSuccess(uint256 tokensToSell) external inState(State.WorkInProgress) {
        require(tokensToSell > 0, "TaskMarket: Amount must be positive");
        require(successToken.balanceOf(msg.sender) >= tokensToSell, "TaskMarket: Insufficient balance");
        
        // Calculate payout using AMM formula
        uint256 payout = _calculateTokenSellPrice(tokensToSell, true);
        require(payout > 0, "TaskMarket: No payout available");
        
        // Burn the tokens
        successToken.burn(msg.sender, tokensToSell);
        
        // Update pool state
        uint256 k = successPool * failurePool;
        successPool -= payout;
        failurePool = k / successPool;
        
        // Transfer payout to seller
        require(_transfer(rewardToken, msg.sender, payout), 
                "TaskMarket: Failed to transfer payout");
        
        emit TokensSold(msg.sender, true, tokensToSell, payout);
    }
    
    /**
     * @dev Sell FAILURE tokens back to the market
     * @param tokensToSell Amount of FAILURE tokens to sell
     */
    function sellFailure(uint256 tokensToSell) external inState(State.WorkInProgress) {
        require(tokensToSell > 0, "TaskMarket: Amount must be positive");
        require(failureToken.balanceOf(msg.sender) >= tokensToSell, "TaskMarket: Insufficient balance");
        
        // Calculate payout using AMM formula
        uint256 payout = _calculateTokenSellPrice(tokensToSell, false);
        require(payout > 0, "TaskMarket: No payout available");
        
        // Burn the tokens
        failureToken.burn(msg.sender, tokensToSell);
        
        // Update pool state
        uint256 k = successPool * failurePool;
        failurePool -= payout;
        successPool = k / failurePool;
        
        // Transfer payout to seller
        require(_transfer(rewardToken, msg.sender, payout), 
                "TaskMarket: Failed to transfer payout");
        
        emit TokensSold(msg.sender, false, tokensToSell, payout);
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
        
        // Calculate payout: user's share of total trading pool
        // Subtract virtual liquidity to get actual trading volume
        uint256 actualTradingVolume = (successPool + failurePool) - VIRTUAL_LIQUIDITY;
        uint256 redeemableAmount = (userShares * actualTradingVolume) / totalWinningShares;
        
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
        
        uint256 actualTradingVolume = (successPool + failurePool) - VIRTUAL_LIQUIDITY;
        
        potentialSuccessWinnings = totalSuccessShares > 0 ? 
            (successShares * actualTradingVolume) / totalSuccessShares : 0;
            
        potentialFailureWinnings = totalFailureShares > 0 ? 
            (failureShares * actualTradingVolume) / totalFailureShares : 0;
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
     * @dev Calculate how many shares would be minted for a given spend amount (Enhanced)
     * @param amountToSpend Amount of reward tokens to spend
     * @param isSuccess Whether buying SUCCESS (true) or FAILURE (false) tokens
     * @return sharesToMint Number of shares that would be minted
     */
    function calculateTokensToMint(uint256 amountToSpend, bool isSuccess) 
        external view returns (uint256 sharesToMint) {
        return _calculateSharesToBuy(amountToSpend, isSuccess);
    }
    
    /**
     * @dev Calculate sell price for tokens
     * @param tokensToSell Amount of tokens to sell
     * @param isSuccess Whether selling SUCCESS or FAILURE tokens
     * @return payout Amount of reward tokens to receive
     */
    function calculateTokenSellPrice(uint256 tokensToSell, bool isSuccess) 
        external view returns (uint256 payout) {
        return _calculateTokenSellPrice(tokensToSell, isSuccess);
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
        
        // CORREGIDO: 1 TUSDC = 1 token (1:1 ratio)
        // amountToSpend está en unidades de TUSDC (6 decimales)
        // Queremos que 1 TUSDC = 1 token (18 decimales)
        // Por lo tanto: amountToSpend * 10^12 = tokens en 18 decimales
        
        sharesToMint = amountToSpend * 10**12; // 1 TUSDC = 1 token
        
        // Ensure minimum shares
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
