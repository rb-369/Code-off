export interface ProblemSeedData {
  slug: string;
  version: number;
  title: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  description: string;
  timeLimitSec: number;
  memoryLimitMb: number;
  starterPython: string;
  starterJs: string;
  starterCpp: string;
  starterJava: string;
  sampleCases: Array<{ input: Record<string, any>; expected: any }>;
  hiddenCases: Array<{ input: Record<string, any>; expected: any }>;
}

export const SEED_PROBLEMS: ProblemSeedData[] = [
  {
    slug: 'two-sum',
    version: 1,
    title: 'Two Sum',
    difficulty: 'EASY',
    timeLimitSec: 2.0,
    memoryLimitMb: 256,
    description: `### Problem Statement
Given an array of integers \`nums\` and an integer \`target\`, return the indices of the two numbers such that they add up to \`target\`.

You may assume that each input would have **exactly one solution**, and you may not use the same element twice.

You can return the answer with indices in ascending order.

### Constraints
- \`2 <= nums.length <= 10^4\`
- \`-10^9 <= nums[i] <= 10^9\`
- \`-10^9 <= target <= 10^9\`
- Exactly one valid answer exists.

### Input / Output Format
- **Input**: \`nums\` (array of integers), \`target\` (integer)
- **Output**: Array of two integers representing 0-based indices [index1, index2]`,
    starterPython: `class Solution:
    def twoSum(self, nums: list[int], target: int) -> list[int]:
        """
        :type nums: List[int]
        :type target: int
        :rtype: List[int]
        """
        # Return indices of the two numbers that sum up to target
        return []
`,
    starterJs: `/**
 * @param {number[]} nums
 * @param {number} target
 * @return {number[]}
 */
function twoSum(nums, target) {
  // Return indices of the two numbers that sum up to target
  return [];
}
`,
    starterCpp: `#include <vector>

class Solution {
public:
    std::vector<int> twoSum(std::vector<int>& nums, int target) {
        // Return indices of the two numbers that sum up to target
        return {};
    }
};
`,
    starterJava: `class Solution {
    public int[] twoSum(int[] nums, int target) {
        // Return indices of the two numbers that sum up to target
        return new int[]{};
    }
}
`,
    sampleCases: [
      {
        input: { nums: [2, 7, 11, 15], target: 9 },
        expected: [0, 1]
      },
      {
        input: { nums: [3, 2, 4], target: 6 },
        expected: [1, 2]
      },
      {
        input: { nums: [3, 3], target: 6 },
        expected: [0, 1]
      }
    ],
    hiddenCases: [
      {
        input: { nums: [-1, -2, -3, -4, -5], target: -8 },
        expected: [2, 4]
      },
      {
        input: { nums: [0, 4, 3, 0], target: 0 },
        expected: [0, 3]
      },
      {
        input: { nums: [-1000000000, 1000000000], target: 0 },
        expected: [0, 1]
      },
      {
        input: { nums: [1, 5, 8, 12, 14, 20], target: 22 },
        expected: [2, 4]
      },
      {
        input: { nums: [10, 20, 30, 40, 50, 60], target: 110 },
        expected: [4, 5]
      },
      {
        input: { nums: [99, 1, 4, 7], target: 8 },
        expected: [1, 3]
      },
      {
        input: { nums: [5, 75, 25], target: 100 },
        expected: [1, 2]
      },
      {
        input: { nums: [-50, 20, -30, 80], target: 50 },
        expected: [2, 3]
      },
      {
        input: { nums: [1234, 5678, 9012, 3456], target: 4690 },
        expected: [0, 3]
      },
      {
        input: { nums: [2, 5, 5, 11], target: 10 },
        expected: [1, 2]
      }
    ]
  },
  {
    slug: 'valid-anagram',
    version: 1,
    title: 'Valid Anagram',
    difficulty: 'EASY',
    timeLimitSec: 2.0,
    memoryLimitMb: 256,
    description: `### Problem Statement
Given two strings \`s\` and \`t\`, return \`true\` if \`t\` is an anagram of \`s\`, and \`false\` otherwise.

An **Anagram** is a word or phrase formed by rearranging the letters of a different word or phrase, typically using all the original letters exactly once.

### Constraints
- \`1 <= s.length, t.length <= 5 * 10^4\`
- \`s\` and \`t\` consist of lowercase English letters.

### Input / Output Format
- **Input**: \`s\` (string), \`t\` (string)
- **Output**: Boolean (\`true\` or \`false\`)`,
    starterPython: `class Solution:
    def isAnagram(self, s: str, t: str) -> bool:
        """
        :type s: str
        :type t: str
        :rtype: bool
        """
        return False
`,
    starterJs: `/**
 * @param {string} s
 * @param {string} t
 * @return {boolean}
 */
function isAnagram(s, t) {
  return false;
}
`,
    starterCpp: `#include <string>

class Solution {
public:
    bool isAnagram(std::string s, std::string t) {
        return false;
    }
};
`,
    starterJava: `class Solution {
    public boolean isAnagram(String s, String t) {
        return false;
    }
}
`,
    sampleCases: [
      {
        input: { s: 'anagram', t: 'nagaram' },
        expected: true
      },
      {
        input: { s: 'rat', t: 'car' },
        expected: false
      },
      {
        input: { s: 'a', t: 'a' },
        expected: true
      }
    ],
    hiddenCases: [
      {
        input: { s: 'ab', t: 'a' },
        expected: false
      },
      {
        input: { s: 'a', t: 'ab' },
        expected: false
      },
      {
        input: { s: 'listen', t: 'silent' },
        expected: true
      },
      {
        input: { s: 'triangle', t: 'integral' },
        expected: true
      },
      {
        input: { s: 'apple', t: 'pale' },
        expected: false
      },
      {
        input: { s: 'aabbcc', t: 'abcabc' },
        expected: true
      },
      {
        input: { s: 'aabbcc', t: 'abcccb' },
        expected: false
      },
      {
        input: { s: 'zzzzzzzzzz', t: 'zzzzzzzzzz' },
        expected: true
      },
      {
        input: { s: 'racecar', t: 'carrace' },
        expected: true
      },
      {
        input: { s: 'abcdefghijklmnopqrstuvwxyz', t: 'zyxwvutsrqponmlkjihgfedcba' },
        expected: true
      }
    ]
  },
  {
    slug: 'reverse-linked-list',
    version: 1,
    title: 'Reverse Linked List',
    difficulty: 'EASY',
    timeLimitSec: 2.0,
    memoryLimitMb: 256,
    description: `### Problem Statement
Given the head of a singly linked list, reverse the list, and return the reversed list.

For judge evaluation and serialization, the linked list is represented as an array of node values from head to tail.

### Constraints
- The number of nodes in the list is in the range \`[0, 5000]\`.
- \`-5000 <= Node.val <= 5000\`

### Input / Output Format
- **Input**: \`head\` (array of integers representing linked list nodes)
- **Output**: Array of integers representing reversed linked list nodes`,
    starterPython: `# Definition for singly-linked list.
# class ListNode:
#     def __init__(self, val=0, next=None):
#         self.val = val
#         self.next = next

class Solution:
    def reverseList(self, head):
        """
        :type head: Optional[ListNode]
        :rtype: Optional[ListNode]
        """
        return None
`,
    starterJs: `/**
 * Definition for singly-linked list.
 * function ListNode(val, next) {
 *     this.val = (val===undefined ? 0 : val);
 *     this.next = (next===undefined ? null : next);
 * }
 */
/**
 * @param {ListNode} head
 * @return {ListNode}
 */
function reverseList(head) {
  return null;
}
`,
    starterCpp: `/**
 * Definition for singly-linked list.
 * struct ListNode {
 *     int val;
 *     ListNode *next;
 *     ListNode() : val(0), next(nullptr) {}
 *     ListNode(int x) : val(x), next(nullptr) {}
 *     ListNode(int x, ListNode *next) : val(x), next(next) {}
 * };
 */
class Solution {
public:
    ListNode* reverseList(ListNode* head) {
        return nullptr;
    }
};
`,
    starterJava: `/**
 * Definition for singly-linked list.
 * public class ListNode {
 *     int val;
 *     ListNode next;
 *     ListNode() {}
 *     ListNode(int val) { this.val = val; }
 *     ListNode(int val, ListNode next) { this.val = val; this.next = next; }
 * }
 */
class Solution {
    public ListNode reverseList(ListNode head) {
        return null;
    }
}
`,
    sampleCases: [
      {
        input: { head: [1, 2, 3, 4, 5] },
        expected: [5, 4, 3, 2, 1]
      },
      {
        input: { head: [1, 2] },
        expected: [2, 1]
      },
      {
        input: { head: [] },
        expected: []
      }
    ],
    hiddenCases: [
      {
        input: { head: [42] },
        expected: [42]
      },
      {
        input: { head: [-1, -2, -3] },
        expected: [-3, -2, -1]
      },
      {
        input: { head: [0, 0, 0, 1] },
        expected: [1, 0, 0, 0]
      },
      {
        input: { head: [1, 1, 1, 1] },
        expected: [1, 1, 1, 1]
      },
      {
        input: { head: [10, -20, 30, -40, 50] },
        expected: [50, -40, 30, -20, 10]
      },
      {
        input: { head: [1, 2, 3, 2, 1] },
        expected: [1, 2, 3, 2, 1]
      },
      {
        input: { head: [9999, -9999] },
        expected: [-9999, 9999]
      },
      {
        input: { head: [1, 3, 5, 7, 9, 11] },
        expected: [11, 9, 7, 5, 3, 1]
      },
      {
        input: { head: [2, 4, 6, 8, 10] },
        expected: [10, 8, 6, 4, 2]
      },
      {
        input: { head: [100, 200, 300, 400, 500, 600, 700] },
        expected: [700, 600, 500, 400, 300, 200, 100]
      }
    ]
  },
  {
    slug: 'longest-substring-without-repeating',
    version: 1,
    title: 'Longest Substring Without Repeating Characters',
    difficulty: 'MEDIUM',
    timeLimitSec: 2.0,
    memoryLimitMb: 256,
    description: `### Problem Statement
Given a string \`s\`, find the length of the **longest substring** without duplicate characters.

### Constraints
- \`0 <= s.length <= 5 * 10^4\`
- \`s\` consists of English letters, digits, symbols, and spaces.

### Input / Output Format
- **Input**: \`s\` (string)
- **Output**: Integer representing the length of the longest substring with unique characters`,
    starterPython: `class Solution:
    def lengthOfLongestSubstring(self, s: str) -> int:
        """
        :type s: str
        :rtype: int
        """
        return 0
`,
    starterJs: `/**
 * @param {string} s
 * @return {number}
 */
function lengthOfLongestSubstring(s) {
  return 0;
}
`,
    starterCpp: `#include <string>

class Solution {
public:
    int lengthOfLongestSubstring(std::string s) {
        return 0;
    }
};
`,
    starterJava: `class Solution {
    public int lengthOfLongestSubstring(String s) {
        return 0;
    }
}
`,
    sampleCases: [
      {
        input: { s: 'abcabcbb' },
        expected: 3
      },
      {
        input: { s: 'bbbbb' },
        expected: 1
      },
      {
        input: { s: 'pwwkew' },
        expected: 3
      }
    ],
    hiddenCases: [
      {
        input: { s: '' },
        expected: 0
      },
      {
        input: { s: ' ' },
        expected: 1
      },
      {
        input: { s: 'au' },
        expected: 2
      },
      {
        input: { s: 'dvdf' },
        expected: 3
      },
      {
        input: { s: 'anviaj' },
        expected: 5
      },
      {
        input: { s: 'abcdefghijklmnopqrstuvwxyz' },
        expected: 26
      },
      {
        input: { s: 'tmmzuxt' },
        expected: 5
      },
      {
        input: { s: 'aab' },
        expected: 2
      },
      {
        input: { s: 'cdd' },
        expected: 2
      },
      {
        input: { s: 'abcbde' },
        expected: 4
      }
    ]
  },
  {
    slug: 'coin-change',
    version: 1,
    title: 'Coin Change',
    difficulty: 'MEDIUM',
    timeLimitSec: 2.0,
    memoryLimitMb: 256,
    description: `### Problem Statement
You are given an integer array \`coins\` representing coins of different denominations and an integer \`amount\` representing a total amount of money.

Return the fewest number of coins that you need to make up that amount. If that amount of money cannot be made up by any combination of the coins, return \`-1\`.

You may assume that you have an infinite number of each kind of coin.

### Constraints
- \`1 <= coins.length <= 12\`
- \`1 <= coins[i] <= 2^31 - 1\`
- \`0 <= amount <= 10^4\`

### Input / Output Format
- **Input**: \`coins\` (array of integers), \`amount\` (integer)
- **Output**: Integer (fewest coins needed, or \`-1\` if impossible)`,
    starterPython: `class Solution:
    def coinChange(self, coins: list[int], amount: int) -> int:
        """
        :type coins: List[int]
        :type amount: int
        :rtype: int
        """
        return -1
`,
    starterJs: `/**
 * @param {number[]} coins
 * @param {number} amount
 * @return {number}
 */
function coinChange(coins, amount) {
  return -1;
}
`,
    starterCpp: `#include <vector>

class Solution {
public:
    int coinChange(std::vector<int>& coins, int amount) {
        return -1;
    }
};
`,
    starterJava: `class Solution {
    public int coinChange(int[] coins, int amount) {
        return -1;
    }
}
`,
    sampleCases: [
      {
        input: { coins: [1, 2, 5], amount: 11 },
        expected: 3
      },
      {
        input: { coins: [2], amount: 3 },
        expected: -1
      },
      {
        input: { coins: [1], amount: 0 },
        expected: 0
      }
    ],
    hiddenCases: [
      {
        input: { coins: [1], amount: 1 },
        expected: 1
      },
      {
        input: { coins: [1], amount: 2 },
        expected: 2
      },
      {
        input: { coins: [2, 5, 10, 1], amount: 27 },
        expected: 4
      },
      {
        input: { coins: [186, 419, 83, 408], amount: 6249 },
        expected: 20
      },
      {
        input: { coins: [3, 7], amount: 5 },
        expected: -1
      },
      {
        input: { coins: [2], amount: 1 },
        expected: -1
      },
      {
        input: { coins: [1, 3, 4], amount: 6 },
        expected: 2
      },
      {
        input: { coins: [2, 4, 6], amount: 15 },
        expected: -1
      },
      {
        input: { coins: [5, 10, 25], amount: 100 },
        expected: 4
      },
      {
        input: { coins: [1, 5, 10, 25], amount: 99 },
        expected: 9
      }
    ]
  }
];
