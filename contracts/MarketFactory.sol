// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "./TaskMarket.sol";

/**
 * @title MarketFactory
 * @dev Factory contract to deploy and manage TaskMarket instances
 * @dev Provides a centralized registry of all markets created through Labora
 */
contract MarketFactory {
    // Struct to store market information
    struct MarketInfo {
        address marketAddress;
        address client;
        string description;
        address rewardToken;
        uint256 rewardAmount;
        uint256 createdAt;
        bool isActive;
    }
    
    // State Variables
    address public owner;
    uint256 public marketCount;
    uint256 public platformFeePercentage; // Fee in basis points (100 = 1%)
    address public feeRecipient;
    
    // Mappings
    mapping(uint256 => MarketInfo) public markets;
    mapping(address => uint256[]) public clientMarkets; // Markets created by each client
    mapping(address => uint256[]) public freelancerMarkets; // Markets accepted by each freelancer
    mapping(address => bool) public approvedResolvers; // Approved resolver addresses
    mapping(address => bool) public supportedTokens; // Supported reward tokens
    
    // Events
    event MarketCreated(
        uint256 indexed marketId,
        address indexed marketAddress,
        address indexed client,
        string description,
        address rewardToken,
        uint256 rewardAmount
    );
    event ResolverApproved(address indexed resolver, bool approved);
    event TokenSupported(address indexed token, bool supported);
    event PlatformFeeUpdated(uint256 newFee);
    event FeeRecipientUpdated(address newRecipient);
    event MarketDeactivated(uint256 indexed marketId);
    
    modifier onlyOwner() {
        require(msg.sender == owner, "MarketFactory: Only owner can call this function");
        _;
    }
    
    modifier onlyApprovedResolver(address _resolver) {
        require(approvedResolvers[_resolver], "MarketFactory: Resolver not approved");
        _;
    }
    
    modifier onlySupportedToken(address _token) {
        require(supportedTokens[_token], "MarketFactory: Token not supported");
        _;
    }
    
    /**
     * @dev Constructor sets the factory owner and initial configuration
     * @param _owner Factory owner address
     * @param _feeRecipient Address to receive platform fees
     * @param _platformFeePercentage Platform fee in basis points (100 = 1%)
     */
    constructor(
        address _owner,
        address _feeRecipient, 
        uint256 _platformFeePercentage
    ) {
        require(_owner != address(0), "MarketFactory: Invalid owner address");
        require(_feeRecipient != address(0), "MarketFactory: Invalid fee recipient");
        require(_platformFeePercentage <= 1000, "MarketFactory: Fee too high"); // Max 10%
        
        owner = _owner;
        feeRecipient = _feeRecipient;
        platformFeePercentage = _platformFeePercentage;
        marketCount = 0;
    }
    
    /**
     * @dev Creates a new TaskMarket instance
     * @param _description Task description
     * @param _requirements Acceptance criteria for the task
     * @param _deliverables Expected deliverables
     * @param _resolver Address that will resolve the task outcome
     * @param _rewardToken ERC20 token used for rewards
     * @param _rewardAmount Amount of reward tokens for task completion
     * @return marketId Unique identifier for the created market
     * @return marketAddress Address of the created TaskMarket contract
     */
    function createMarket(
        string memory _description,
        string memory _requirements,
        string memory _deliverables,
        address _resolver,
        address _rewardToken,
        uint256 _rewardAmount
    ) 
        external 
        onlyApprovedResolver(_resolver)
        onlySupportedToken(_rewardToken)
        returns (uint256 marketId, address marketAddress) 
    {
        require(bytes(_description).length > 0, "MarketFactory: Description cannot be empty");
        require(_rewardAmount > 0, "MarketFactory: Reward amount must be positive");
        
        // Create new TaskMarket
        TaskMarket newMarket = new TaskMarket(
            msg.sender, // client address
            _description,
            _requirements,
            _deliverables,
            _resolver,
            _rewardToken,
            _rewardAmount
        );
        
        marketAddress = address(newMarket);
        marketId = marketCount;
        
        // Store market information
        markets[marketId] = MarketInfo({
            marketAddress: marketAddress,
            client: msg.sender,
            description: _description,
            rewardToken: _rewardToken,
            rewardAmount: _rewardAmount,
            createdAt: block.timestamp,
            isActive: true
        });
        
        // Update mappings
        clientMarkets[msg.sender].push(marketId);
        marketCount++;
        
        emit MarketCreated(
            marketId,
            marketAddress,
            msg.sender,
            _description,
            _rewardToken,
            _rewardAmount
        );
        
        return (marketId, marketAddress);
    }
    
    /**
     * @dev Get all markets created by a specific client
     * @param _client Client address
     * @return marketIds Array of market IDs created by the client
     */
    function getClientMarkets(address _client) external view returns (uint256[] memory marketIds) {
        return clientMarkets[_client];
    }
    
    /**
     * @dev Get all markets accepted by a specific freelancer
     * @param _freelancer Freelancer address  
     * @return marketIds Array of market IDs accepted by the freelancer
     */
    function getFreelancerMarkets(address _freelancer) external view returns (uint256[] memory marketIds) {
        return freelancerMarkets[_freelancer];
    }
    
    /**
     * @dev Get market information by ID
     * @param _marketId Market identifier
     * @return info MarketInfo struct containing market details
     */
    function getMarketInfo(uint256 _marketId) external view returns (MarketInfo memory info) {
        require(_marketId < marketCount, "MarketFactory: Market does not exist");
        return markets[_marketId];
    }
    
    /**
     * @dev Get all active markets with pagination
     * @param _offset Starting index
     * @param _limit Maximum number of markets to return
     * @return marketInfos Array of MarketInfo structs
     * @return totalActive Total number of active markets
     */
    function getActiveMarkets(uint256 _offset, uint256 _limit) 
        external view returns (MarketInfo[] memory marketInfos, uint256 totalActive) 
    {
        // Count active markets
        totalActive = 0;
        for (uint256 i = 0; i < marketCount; i++) {
            if (markets[i].isActive) {
                totalActive++;
            }
        }
        
        // Return empty array if offset is beyond active markets
        if (_offset >= totalActive) {
            return (new MarketInfo[](0), totalActive);
        }
        
        // Calculate actual limit
        uint256 actualLimit = _limit;
        if (_offset + _limit > totalActive) {
            actualLimit = totalActive - _offset;
        }
        
        // Fill result array
        marketInfos = new MarketInfo[](actualLimit);
        uint256 activeIndex = 0;
        uint256 resultIndex = 0;
        
        for (uint256 i = 0; i < marketCount && resultIndex < actualLimit; i++) {
            if (markets[i].isActive) {
                if (activeIndex >= _offset) {
                    marketInfos[resultIndex] = markets[i];
                    resultIndex++;
                }
                activeIndex++;
            }
        }
        
        return (marketInfos, totalActive);
    }
    
    /**
     * @dev Record when a freelancer accepts a market (called by TaskMarket)
     * @param _marketId Market identifier
     * @param _freelancer Freelancer address
     */
    function recordFreelancerAcceptance(uint256 _marketId, address _freelancer) external {
        require(_marketId < marketCount, "MarketFactory: Market does not exist");
        require(msg.sender == markets[_marketId].marketAddress, "MarketFactory: Only market can call");
        
        freelancerMarkets[_freelancer].push(_marketId);
    }
    
    /**
     * @dev Approve or revoke a resolver (only owner)
     * @param _resolver Resolver address
     * @param _approved Whether to approve or revoke
     */
    function setResolverApproval(address _resolver, bool _approved) external onlyOwner {
        require(_resolver != address(0), "MarketFactory: Invalid resolver address");
        approvedResolvers[_resolver] = _approved;
        emit ResolverApproved(_resolver, _approved);
    }
    
    /**
     * @dev Add or remove support for a reward token (only owner)
     * @param _token Token address
     * @param _supported Whether to support or remove support
     */
    function setTokenSupport(address _token, bool _supported) external onlyOwner {
        require(_token != address(0), "MarketFactory: Invalid token address");
        supportedTokens[_token] = _supported;
        emit TokenSupported(_token, _supported);
    }
    
    /**
     * @dev Update platform fee percentage (only owner)
     * @param _newFeePercentage New fee in basis points (100 = 1%)
     */
    function setPlatformFee(uint256 _newFeePercentage) external onlyOwner {
        require(_newFeePercentage <= 1000, "MarketFactory: Fee too high"); // Max 10%
        platformFeePercentage = _newFeePercentage;
        emit PlatformFeeUpdated(_newFeePercentage);
    }
    
    /**
     * @dev Update fee recipient address (only owner)
     * @param _newRecipient New fee recipient address
     */
    function setFeeRecipient(address _newRecipient) external onlyOwner {
        require(_newRecipient != address(0), "MarketFactory: Invalid recipient address");
        feeRecipient = _newRecipient;
        emit FeeRecipientUpdated(_newRecipient);
    }
    
    /**
     * @dev Deactivate a market (only owner, for emergency situations)
     * @param _marketId Market identifier
     */
    function deactivateMarket(uint256 _marketId) external onlyOwner {
        require(_marketId < marketCount, "MarketFactory: Market does not exist");
        require(markets[_marketId].isActive, "MarketFactory: Market already inactive");
        
        markets[_marketId].isActive = false;
        emit MarketDeactivated(_marketId);
    }
    
    /**
     * @dev Check if a resolver is approved
     * @param _resolver Resolver address
     * @return approved Whether the resolver is approved
     */
    function isResolverApproved(address _resolver) external view returns (bool approved) {
        return approvedResolvers[_resolver];
    }
    
    /**
     * @dev Check if a token is supported
     * @param _token Token address
     * @return supported Whether the token is supported
     */
    function isTokenSupported(address _token) external view returns (bool supported) {
        return supportedTokens[_token];
    }
    
    /**
     * @dev Transfer ownership to a new address (only owner)
     * @param _newOwner New owner address
     */
    function transferOwnership(address _newOwner) external onlyOwner {
        require(_newOwner != address(0), "MarketFactory: Invalid new owner address");
        owner = _newOwner;
    }
}
