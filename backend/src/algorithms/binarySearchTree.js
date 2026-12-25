/**
 * Binary Search Tree (BST) Implementation for Order ID Indexing & Retrieval.
 * Preserves original structure/binary_search_tree.py.
 * Time Complexity: O(log n) average insert/search, O(n) worst-case skewed, O(n) inorder.
 * Space Complexity: O(n) nodes + O(h) recursion stack.
 */

class BSTNode {
  constructor(orderNumber, orderData = null) {
    this.orderNumber = orderNumber;
    this.orderData = orderData;
    this.left = null;
    this.right = null;
  }
}

class BinarySearchTree {
  constructor() {
    this.root = null;
  }

  insert(orderNumber, orderData = null) {
    if (this.root === null) {
      this.root = new BSTNode(orderNumber, orderData);
      return;
    }
    this._insertRecursive(this.root, orderNumber, orderData);
  }

  _insertRecursive(current, orderNumber, orderData) {
    if (orderNumber < current.orderNumber) {
      if (current.left === null) {
        current.left = new BSTNode(orderNumber, orderData);
      } else {
        this._insertRecursive(current.left, orderNumber, orderData);
      }
    } else if (orderNumber > current.orderNumber) {
      if (current.right === null) {
        current.right = new BSTNode(orderNumber, orderData);
      } else {
        this._insertRecursive(current.right, orderNumber, orderData);
      }
    } else if (orderData !== null) {
      current.orderData = orderData;
    }
  }

  /**
   * Build a balanced BST from sorted or unsorted orders for demonstration clarity,
   * or insert sequentially to inspect raw tree height vs balanced height.
   */
  insertBalanced(orders) {
    const sorted = [...orders].sort((a, b) => a.orderNumber - b.orderNumber);
    const build = (arr, start, end) => {
      if (start > end) return;
      const mid = Math.floor((start + end) / 2);
      this.insert(arr[mid].orderNumber, arr[mid]);
      build(arr, start, mid - 1);
      build(arr, mid + 1, end);
    };
    build(sorted, 0, sorted.length - 1);
  }

  search(orderNumber) {
    const node = this._searchRecursive(this.root, orderNumber);
    if (node !== null) {
      return node.orderData !== null ? node.orderData : true;
    }
    return null;
  }

  _searchRecursive(current, orderNumber) {
    if (current === null || current.orderNumber === orderNumber) {
      return current;
    }
    if (orderNumber < current.orderNumber) {
      return this._searchRecursive(current.left, orderNumber);
    }
    return this._searchRecursive(current.right, orderNumber);
  }

  searchWithPath(orderNumber) {
    let comparisons = 0;
    const path = [];
    let current = this.root;

    while (current !== null) {
      comparisons += 1;
      path.push({
        orderNumber: current.orderNumber,
        direction:
          orderNumber === current.orderNumber
            ? 'MATCH'
            : orderNumber < current.orderNumber
            ? 'LEFT'
            : 'RIGHT',
      });

      if (current.orderNumber === orderNumber) {
        return {
          found: true,
          orderData: current.orderData,
          comparisons,
          path,
        };
      }
      current = orderNumber < current.orderNumber ? current.left : current.right;
    }

    return {
      found: false,
      orderData: null,
      comparisons,
      path,
    };
  }

  getInorderList() {
    const result = [];
    const traverse = (node) => {
      if (node !== null) {
        traverse(node.left);
        result.push(node.orderNumber);
        traverse(node.right);
      }
    };
    traverse(this.root);
    return result;
  }

  getHeight(node = this.root) {
    if (node === null) return 0;
    return 1 + Math.max(this.getHeight(node.left), this.getHeight(node.right));
  }

  toTreeJSON(node = this.root) {
    if (node === null) return null;
    return {
      orderNumber: node.orderNumber,
      customerName: node.orderData?.customerName || null,
      status: node.orderData?.status || null,
      left: this.toTreeJSON(node.left),
      right: this.toTreeJSON(node.right),
    };
  }
}

module.exports = { BSTNode, BinarySearchTree };
