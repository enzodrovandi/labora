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
    
    // Constants for AMM
    uint256 private constant INITIAL_POOL_SIZE = 1000 * 10**6; // 1000 tokens initial liquidity (6 decimals like USDC)
    uint256 private constant MIN_POOL_SIZE = 1 * 10**3; // Minimum pool size to prevent division by zero
    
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
        
        // Initialize AMM pools with equal liquidity
        successPool = INITIAL_POOL_SIZE;
        failurePool = INITIAL_POOL_SIZE;
        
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
     * @dev Buy SUCCESS tokens using reward tokens
     * @param amountToSpend Amount of reward tokens to spend
     */
    function buySuccess(uint256 amountToSpend) external inState(State.WorkInProgress) {
        require(amountToSpend > 0, "TaskMarket: Amount must be positive");
        
        uint256 tokensToMint = _calculateTokensToMint(amountToSpend, true);
        require(tokensToMint > 0, "TaskMarket: No tokens to mint");
        
        // Transfer payment from user
        require(_transferFrom(rewardToken, msg.sender, address(this), amountToSpend),
                "TaskMarket: Failed to transfer payment");
        
        // Update pool state with AMM logic
        uint256 k = successPool * failurePool;
        successPool += amountToSpend;
        failurePool = k / successPool;
        
        // Mint and transfer tokens to user
        successToken.mint(msg.sender, tokensToMint);
        
        emit TokensPurchased(msg.sender, true, amountToSpend, tokensToMint);
    }
    
    /**
     * @dev Buy FAILURE tokens using reward tokens
     * @param amountToSpend Amount of reward tokens to spend
     */
    function buyFailure(uint256 amountToSpend) external inState(State.WorkInProgress) {
        require(amountToSpend > 0, "TaskMarket: Amount must be positive");
        
        uint256 tokensToMint = _calculateTokensToMint(amountToSpend, false);
        require(tokensToMint > 0, "TaskMarket: No tokens to mint");
        
        // Transfer payment from user
        require(_transferFrom(rewardToken, msg.sender, address(this), amountToSpend),
                "TaskMarket: Failed to transfer payment");
        
        // Update pool state with AMM logic
        uint256 k = successPool * failurePool;
        failurePool += amountToSpend;
        successPool = k / failurePool;
        
        // Mint and transfer tokens to user
        failureToken.mint(msg.sender, tokensToMint);
        
        emit TokensPurchased(msg.sender, false, amountToSpend, tokensToMint);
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
     * @dev Redeem winning tokens for reward tokens after market resolution
     */
    function redeemWinnings() external inState(State.Resolved) {
        uint256 redeemableAmount = 0;
        
        if (wasSuccessful) {
            // SUCCESS tokens are winners
            uint256 successBalance = successToken.balanceOf(msg.sender);
            if (successBalance > 0) {
                redeemableAmount = successBalance; // 1:1 redemption rate
                successToken.burn(msg.sender, successBalance);
            }
        } else {
            // FAILURE tokens are winners
            uint256 failureBalance = failureToken.balanceOf(msg.sender);
            if (failureBalance > 0) {
                redeemableAmount = failureBalance; // 1:1 redemption rate
                failureToken.burn(msg.sender, failureBalance);
            }
        }
        
        require(redeemableAmount > 0, "TaskMarket: No winnings to redeem");
        
        // Calculate actual payout based on available trading pool
        uint256 totalTradingPool = successPool + failurePool;
        require(_transfer(rewardToken, msg.sender, redeemableAmount),
                "TaskMarket: Failed to transfer winnings");
        
        emit WinningsRedeemed(msg.sender, redeemableAmount);
    }
    
    /**
     * @dev Get current market price of SUCCESS tokens (0-1 range)
     * @return price Price as ratio successPool / (successPool + failurePool)
     */
    function getSuccessPrice() external view returns (uint256 price) {
        uint256 totalPool = successPool + failurePool;
        if (totalPool == 0) return 50; // 50% if no trading has occurred
        return (successPool * 100) / totalPool; // Return as percentage
    }
    
    /**
     * @dev Get current market price of FAILURE tokens (0-1 range)
     * @return price Price as ratio failurePool / (successPool + failurePool)
     */
    function getFailurePrice() external view returns (uint256 price) {
        uint256 totalPool = successPool + failurePool;
        if (totalPool == 0) return 50; // 50% if no trading has occurred
        return (failurePool * 100) / totalPool; // Return as percentage
    }
    
    /**
     * @dev Calculate how many tokens would be minted for a given spend amount
     * @param amountToSpend Amount of reward tokens to spend
     * @param isSuccess Whether buying SUCCESS (true) or FAILURE (false) tokens
     * @return tokensToMint Number of outcome tokens that would be minted
     */
    function calculateTokensToMint(uint256 amountToSpend, bool isSuccess) 
        external view returns (uint256 tokensToMint) {
        return _calculateTokensToMint(amountToSpend, isSuccess);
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
     * @dev Internal function to calculate tokens to mint using constant product formula
     * @param amountToSpend Amount of reward tokens to spend
     * @param isSuccess Whether buying SUCCESS or FAILURE tokens
     * @return tokensToMint Number of tokens to mint
     */
    function _calculateTokensToMint(uint256 amountToSpend, bool isSuccess) 
        internal view returns (uint256 tokensToMint) {
        
        if (isSuccess) {
            // Constant product AMM: k = successPool * failurePool
            // When buying SUCCESS, we increase successPool and want to maintain k
            // newSuccessPool = successPool + amountToSpend
            // newFailurePool = k / newSuccessPool
            // tokensToMint = failurePool - newFailurePool
            
            uint256 k = successPool * failurePool;
            uint256 newSuccessPool = successPool + amountToSpend;
            uint256 newFailurePool = k / newSuccessPool;
            
            // Tokens minted = reduction in failure pool (conservation of probability)
            tokensToMint = failurePool > newFailurePool ? failurePool - newFailurePool : amountToSpend;
        } else {
            // Same logic for failure tokens
            uint256 k = successPool * failurePool;
            uint256 newFailurePool = failurePool + amountToSpend;
            uint256 newSuccessPool = k / newFailurePool;
            
            // Tokens minted = reduction in success pool
            tokensToMint = successPool > newSuccessPool ? successPool - newSuccessPool : amountToSpend;
        }
        
        return tokensToMint;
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
        return success && (data.length == 0 || abi.decode(data, (bool)));
    }
}
