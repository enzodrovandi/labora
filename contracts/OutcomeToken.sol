// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title OutcomeToken
 * @dev Basic ERC20 token for prediction market outcomes (SUCCESS/FAILURE tokens)
 * @dev Only the owner (TaskMarket contract) can mint new tokens
 */
contract OutcomeToken {
    // ERC20 Basic Variables
    string public name;
    string public symbol;
    uint8 public constant decimals = 6; // Cambiado de 18 a 6 para consistencia con USDC
    uint256 public totalSupply;
    
    // Owner who can mint tokens (will be the TaskMarket contract)
    address public owner;
    
    // ERC20 Mappings
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;
    
    // Events
    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);
    event Mint(address indexed to, uint256 value);
    event Burn(address indexed from, uint256 value);
    
    modifier onlyOwner() {
        require(msg.sender == owner, "OutcomeToken: Only owner can call this function");
        _;
    }
    
    /**
     * @dev Constructor sets the token name, symbol and owner
     * @param _name Token name (e.g., "SUCCESS Token" or "FAILURE Token")
     * @param _symbol Token symbol (e.g., "SUCCESS" or "FAILURE")
     * @param _owner Address that can mint tokens (TaskMarket contract)
     */
    constructor(string memory _name, string memory _symbol, address _owner) {
        name = _name;
        symbol = _symbol;
        owner = _owner;
    }
    
    /**
     * @dev Transfer tokens from sender to another address
     * @param to Recipient address
     * @param value Amount to transfer
     * @return success Boolean indicating success
     */
    function transfer(address to, uint256 value) public returns (bool success) {
        require(to != address(0), "OutcomeToken: Cannot transfer to zero address");
        require(balanceOf[msg.sender] >= value, "OutcomeToken: Insufficient balance");
        
        balanceOf[msg.sender] -= value;
        balanceOf[to] += value;
        
        emit Transfer(msg.sender, to, value);
        return true;
    }
    
    /**
     * @dev Transfer tokens from one address to another (with allowance)
     * @param from Source address
     * @param to Recipient address
     * @param value Amount to transfer
     * @return success Boolean indicating success
     */
    function transferFrom(address from, address to, uint256 value) public returns (bool success) {
        require(to != address(0), "OutcomeToken: Cannot transfer to zero address");
        require(balanceOf[from] >= value, "OutcomeToken: Insufficient balance");
        require(allowance[from][msg.sender] >= value, "OutcomeToken: Insufficient allowance");
        
        balanceOf[from] -= value;
        balanceOf[to] += value;
        allowance[from][msg.sender] -= value;
        
        emit Transfer(from, to, value);
        return true;
    }
    
    /**
     * @dev Approve spender to transfer tokens on behalf of owner
     * @param spender Address to approve
     * @param value Amount to approve
     * @return success Boolean indicating success
     */
    function approve(address spender, uint256 value) public returns (bool success) {
        allowance[msg.sender][spender] = value;
        emit Approval(msg.sender, spender, value);
        return true;
    }
    
    /**
     * @dev Mint new tokens (only owner can call)
     * @param to Address to mint tokens to
     * @param value Amount to mint
     */
    function mint(address to, uint256 value) public onlyOwner {
        require(to != address(0), "OutcomeToken: Cannot mint to zero address");
        
        totalSupply += value;
        balanceOf[to] += value;
        
        emit Transfer(address(0), to, value);
        emit Mint(to, value);
    }
    
    /**
     * @dev Burn tokens from an address (only owner can call)
     * @param from Address to burn tokens from
     * @param value Amount to burn
     */
    function burn(address from, uint256 value) public onlyOwner {
        require(balanceOf[from] >= value, "OutcomeToken: Insufficient balance to burn");
        
        balanceOf[from] -= value;
        totalSupply -= value;
        
        emit Transfer(from, address(0), value);
        emit Burn(from, value);
    }
}
