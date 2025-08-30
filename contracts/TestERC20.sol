// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title TestERC20
 * @dev Simple ERC20 token for testing purposes
 * @dev Includes mint function for easy testing
 */
contract TestERC20 {
    string public name;
    string public symbol;
    uint8 public decimals;
    uint256 public totalSupply;
    
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;
    
    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);
    
    constructor(string memory _name, string memory _symbol, uint8 _decimals) {
        name = _name;
        symbol = _symbol;
        decimals = _decimals;
        
        // Mint initial supply to deployer (1 million tokens)
        uint256 initialSupply = 1_000_000 * 10**_decimals;
        totalSupply = initialSupply;
        balanceOf[msg.sender] = initialSupply;
        emit Transfer(address(0), msg.sender, initialSupply);
    }
    
    function transfer(address to, uint256 value) public returns (bool) {
        require(to != address(0), "TestERC20: transfer to zero address");
        require(balanceOf[msg.sender] >= value, "TestERC20: insufficient balance");
        
        balanceOf[msg.sender] -= value;
        balanceOf[to] += value;
        emit Transfer(msg.sender, to, value);
        return true;
    }
    
    function transferFrom(address from, address to, uint256 value) public returns (bool) {
        require(to != address(0), "TestERC20: transfer to zero address");
        require(balanceOf[from] >= value, "TestERC20: insufficient balance");
        require(allowance[from][msg.sender] >= value, "TestERC20: insufficient allowance");
        
        balanceOf[from] -= value;
        balanceOf[to] += value;
        allowance[from][msg.sender] -= value;
        emit Transfer(from, to, value);
        return true;
    }
    
    function approve(address spender, uint256 value) public returns (bool) {
        allowance[msg.sender][spender] = value;
        emit Approval(msg.sender, spender, value);
        return true;
    }
    
    // Mint function for easy testing
    function mint(address to, uint256 value) public {
        require(to != address(0), "TestERC20: mint to zero address");
        totalSupply += value;
        balanceOf[to] += value;
        emit Transfer(address(0), to, value);
    }
}
