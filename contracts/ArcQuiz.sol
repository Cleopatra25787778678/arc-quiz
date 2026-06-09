// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract ArcQuiz {
    struct Quiz { address creator; string question; bytes32 answerHash; uint256 reward; uint256 entryFee; uint256 pool; bool solved; address winner; uint256 createdAt; }
    Quiz[] public quizzes;
    mapping(uint256 => mapping(address => bool)) public attempted;
    event QuizCreated(uint256 indexed id, address creator, string question, uint256 reward);
    event Attempt(uint256 indexed id, address player, bool correct);
    event Solved(uint256 indexed id, address winner, uint256 prize);
    function create(string calldata question, bytes32 answerHash, uint256 entryFee) external payable {
        require(msg.value > 0, "Reward required");
        quizzes.push(Quiz(msg.sender, question, answerHash, msg.value, entryFee, msg.value, false, address(0), block.timestamp));
        emit QuizCreated(quizzes.length-1, msg.sender, question, msg.value);
    }
    function answer(uint256 id, string calldata ans) external payable {
        Quiz storage q = quizzes[id];
        require(!q.solved, "Already solved");
        require(msg.value == q.entryFee, "Wrong fee");
        q.pool += msg.value;
        attempted[id][msg.sender] = true;
        bool correct = keccak256(abi.encodePacked(ans)) == q.answerHash;
        emit Attempt(id, msg.sender, correct);
        if (correct) {
            q.solved = true; q.winner = msg.sender;
            uint256 prize = q.pool;
            (bool ok,) = payable(msg.sender).call{value: prize}(""); require(ok,"fail");
            emit Solved(id, msg.sender, prize);
        }
    }
    function getQuiz(uint256 id) external view returns (Quiz memory) { return quizzes[id]; }
    function totalQuizzes() external view returns (uint256) { return quizzes.length; }
}