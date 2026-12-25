# Data Structures & Algorithms Mapping Guide

This document explains how every data structure and algorithm from the original Python MCA project (`ADT26COMM0727_PATEL_MADHAV_VAIBHAVKUMAR`) is preserved and integrated with PostgreSQL in `backend/src/algorithms/` and `backend/src/services/dsaService.js`.

| Original Python File | Web Backend Module | PostgreSQL Integration | Complexity |
| :--- | :--- | :--- | :--- |
| `structure/linked_list.py` (`OrderLinkedList`) | `algorithms/linkedList.js` | Hydrated from active orders (`PENDING`, `PREPARING`, `READY`) to display node chains and pointer links (`nextOrderNumber`). | Append $O(n)$, Search $O(n)$, Delete $O(n)$ find + $O(1)$ unlink |
| `structure/queue.py` (`OrderQueue`) | `algorithms/queue.js` | Hydrated from chronological kitchen orders (`createdAt ASC`) demonstrating FIFO service. | Enqueue $O(1)$, Dequeue $O(n)$, Peek $O(1)$ |
| `structure/priority_queue.py` (`OrderPriorityQueue`) | `algorithms/priorityQueue.js` | Ranks active orders (`1=VIP`, `2=Express`, `3=Normal`) with FIFO tie-breaking for equal priorities. | Enqueue $O(1)$, Dequeue $O(n)$ |
| `structure/stack.py` (`OrderStack`) | `algorithms/stack.js` | Tracks recent reversible status actions; `POST /api/dsa/undo` enforces financial guards (blocks PAID/COMPLETED undo) and writes `audit_logs`. | Push $O(1)$, Pop $O(1)$, Peek $O(1)$ |
| `structure/binary_search_tree.py` (`BinarySearchTree`) | `algorithms/binarySearchTree.js` | Indexes all persisted `orderNumber` keys for $O(\log n)$ lookup with path comparison vs Linear Search and ascending inorder traversal. | Search $O(\log n)$ avg, Inorder $O(n)$ |
| `structure/graph.py` (`CanteenGraph`) | `algorithms/graph.js` | Loads vertices from `preparation_stations` and edges from `station_connections`; runs BFS, DFS, and BFS shortest path. | BFS $O(V + E)$, DFS $O(V + E)$ |
| `canteen/search_sort.py` | `algorithms/searchSort.js` | Runs `linearSearchFoodByCode`, `linearSearchFoodByName`, `bubbleSortFoodByPrice` (with early-exit `swapped` flag), and `insertionSortOrdersByAmount` on live DB datasets. | Linear $O(n)$, Bubble $O(n^2)$, Insertion $O(n^2)$ |
