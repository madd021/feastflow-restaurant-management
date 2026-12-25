/**
 * Graph (Adjacency List) Implementation for Food Counter & Station Navigation.
 * Preserves original structure/graph.py (CanteenGraph) with BFS & DFS traversals.
 * Time Complexity: BFS O(V + E), DFS O(V + E).
 * Space Complexity: O(V + E) adjacency list + O(V) visited set.
 */

class CanteenGraph {
  constructor() {
    this.graph = {};
  }

  addCounter(counterName) {
    if (!this.graph[counterName]) {
      this.graph[counterName] = [];
    }
  }

  addConnection(counter1, counter2) {
    if (!this.graph[counter1]) this.addCounter(counter1);
    if (!this.graph[counter2]) this.addCounter(counter2);

    if (!this.graph[counter1].includes(counter2)) {
      this.graph[counter1].push(counter2);
    }
    if (!this.graph[counter2].includes(counter1)) {
      this.graph[counter2].push(counter1);
    }
  }

  getAdjacencyList() {
    return this.graph;
  }

  bfs(startCounter) {
    if (!this.graph[startCounter]) {
      return null;
    }
    const visited = new Set();
    const queue = [startCounter];
    const traversalOrder = [];
    const steps = [];

    while (queue.length > 0) {
      const counter = queue.shift();
      if (!visited.has(counter)) {
        visited.add(counter);
        traversalOrder.push(counter);
        const unvisitedNeighbors = [];
        for (const neighbor of this.graph[counter]) {
          if (!visited.has(neighbor)) {
            queue.push(neighbor);
            unvisitedNeighbors.push(neighbor);
          }
        }
        steps.push({
          step: traversalOrder.length,
          station: counter,
          queuedNeighbors: unvisitedNeighbors,
        });
      }
    }

    return { startCounter, traversalOrder, steps };
  }

  dfs(startCounter) {
    if (!this.graph[startCounter]) {
      return null;
    }
    const visited = new Set();
    const traversalOrder = [];
    const steps = [];

    const dfsRecursive = (counter, depth) => {
      visited.add(counter);
      traversalOrder.push(counter);
      steps.push({
        step: traversalOrder.length,
        station: counter,
        depth,
      });
      for (const neighbor of this.graph[counter] || []) {
        if (!visited.has(neighbor)) {
          dfsRecursive(neighbor, depth + 1);
        }
      }
    };

    dfsRecursive(startCounter, 0);
    return { startCounter, traversalOrder, steps };
  }

  shortestPath(startCounter, targetCounter) {
    if (!this.graph[startCounter] || !this.graph[targetCounter]) {
      return null;
    }
    if (startCounter === targetCounter) {
      return [startCounter];
    }
    const visited = new Set([startCounter]);
    const queue = [[startCounter]];

    while (queue.length > 0) {
      const path = queue.shift();
      const current = path[path.length - 1];
      for (const neighbor of this.graph[current] || []) {
        if (neighbor === targetCounter) {
          return [...path, neighbor];
        }
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push([...path, neighbor]);
        }
      }
    }
    return null;
  }
}

module.exports = { CanteenGraph };
