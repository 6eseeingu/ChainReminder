// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract ChainReminder {
    struct Reminder {
        address owner;
        string title;
        string note;
        uint256 remindAt;
        bool triggered;
        bool recurring;
        uint256 intervalSeconds;
        uint256 nextRemindAt;
        uint256 createdAt;
    }

    Reminder[] public reminders;
    mapping(address => uint256[]) private myReminders;

    function create(string calldata title, string calldata note, uint256 remindAt, bool recurring, uint256 intervalSeconds) external returns (uint256) {
        require(remindAt > block.timestamp, "Must be future");
        if (recurring) require(intervalSeconds > 0, "Interval required");
        uint256 id = reminders.length;
        reminders.push(Reminder(msg.sender, title, note, remindAt, false, recurring, intervalSeconds, remindAt, block.timestamp));
        myReminders[msg.sender].push(id);
        return id;
    }

    function trigger(uint256 id) external {
        Reminder storage r = reminders[id];
        require(block.timestamp >= r.remindAt, "Not time yet");
        require(!r.triggered || r.recurring, "Already triggered");
        r.triggered = true;
        if (r.recurring) {
            r.remindAt = r.nextRemindAt + r.intervalSeconds;
            r.nextRemindAt = r.remindAt;
            r.triggered = false;
        }
    }

    function cancel(uint256 id) external {
        require(reminders[id].owner == msg.sender, "Not owner");
        reminders[id].triggered = true;
        reminders[id].recurring = false;
    }

    function getReminder(uint256 id) external view returns (Reminder memory) { return reminders[id]; }
    function getMyReminders() external view returns (uint256[] memory) { return myReminders[msg.sender]; }
    function getDue() external view returns (uint256[] memory) {
        uint256[] memory ids = myReminders[msg.sender];
        uint256 count = 0;
        for (uint256 i = 0; i < ids.length; i++) {
            Reminder memory r = reminders[ids[i]];
            if (!r.triggered && block.timestamp >= r.remindAt) count++;
        }
        uint256[] memory result = new uint256[](count);
        uint256 idx = 0;
        for (uint256 i = 0; i < ids.length; i++) {
            Reminder memory r = reminders[ids[i]];
            if (!r.triggered && block.timestamp >= r.remindAt) result[idx++] = ids[i];
        }
        return result;
    }
    function totalReminders() external view returns (uint256) { return reminders.length; }
}
