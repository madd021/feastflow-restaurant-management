/**
 * Searching and Sorting Algorithms Module.
 * Preserves original canteen/search_sort.py algorithms:
 * - Linear Search for food items and orders
 * - Bubble Sort for food prices and names (with early-exit swapped flag)
 * - Insertion Sort for order records by amount and order number
 */

function linearSearchFoodByCode(items, foodCode) {
  let comparisons = 0;
  for (let i = 0; i < items.length; i += 1) {
    comparisons += 1;
    if (items[i].foodCode === foodCode || items[i].id === foodCode) {
      return { found: items[i], index: i, comparisons };
    }
  }
  return { found: null, index: -1, comparisons };
}

function linearSearchFoodByName(items, keyword) {
  const target = String(keyword || '').trim().toLowerCase();
  const matches = [];
  let comparisons = 0;

  for (let i = 0; i < items.length; i += 1) {
    comparisons += 1;
    if (String(items[i].name || '').toLowerCase().includes(target)) {
      matches.push(items[i]);
    }
  }
  return { matches, comparisons };
}

function linearSearchOrderByNumber(orders, orderNumber) {
  let comparisons = 0;
  for (let i = 0; i < orders.length; i += 1) {
    comparisons += 1;
    if (orders[i].orderNumber === orderNumber || orders[i].id === orderNumber) {
      return { found: orders[i], index: i, comparisons };
    }
  }
  return { found: null, index: -1, comparisons };
}

function bubbleSortFoodByPrice(items, ascending = true) {
  const result = items.map((item) => ({ ...item, price: Number(item.price) }));
  const n = result.length;
  let comparisons = 0;
  let swaps = 0;
  let passes = 0;

  for (let i = 0; i < n; i += 1) {
    let swapped = false;
    passes += 1;
    for (let j = 0; j < n - i - 1; j += 1) {
      comparisons += 1;
      const shouldSwap = ascending
        ? result[j].price > result[j + 1].price
        : result[j].price < result[j + 1].price;

      if (shouldSwap) {
        const temp = result[j];
        result[j] = result[j + 1];
        result[j + 1] = temp;
        swapped = true;
        swaps += 1;
      }
    }
    if (!swapped) {
      break;
    }
  }

  return {
    sorted: result,
    metrics: { passes, comparisons, swaps, n },
  };
}

function bubbleSortFoodByName(items, ascending = true) {
  const result = items.map((item) => ({ ...item }));
  const n = result.length;
  let comparisons = 0;
  let swaps = 0;
  let passes = 0;

  for (let i = 0; i < n; i += 1) {
    let swapped = false;
    passes += 1;
    for (let j = 0; j < n - i - 1; j += 1) {
      comparisons += 1;
      const cmp = result[j].name.toLowerCase().localeCompare(result[j + 1].name.toLowerCase());
      const shouldSwap = ascending ? cmp > 0 : cmp < 0;
      if (shouldSwap) {
        const temp = result[j];
        result[j] = result[j + 1];
        result[j + 1] = temp;
        swapped = true;
        swaps += 1;
      }
    }
    if (!swapped) {
      break;
    }
  }

  return {
    sorted: result,
    metrics: { passes, comparisons, swaps, n },
  };
}

function insertionSortOrdersByAmount(orders, ascending = true) {
  const result = orders.map((order) => ({
    ...order,
    totalAmount: Number(order.totalAmount),
  }));
  const n = result.length;
  let comparisons = 0;
  let shifts = 0;

  for (let i = 1; i < n; i += 1) {
    const key = result[i];
    let j = i - 1;

    while (j >= 0) {
      comparisons += 1;
      const shouldShift = ascending
        ? result[j].totalAmount > key.totalAmount
        : result[j].totalAmount < key.totalAmount;

      if (!shouldShift) break;
      result[j + 1] = result[j];
      shifts += 1;
      j -= 1;
    }
    result[j + 1] = key;
  }

  return {
    sorted: result,
    metrics: { comparisons, shifts, n },
  };
}

function insertionSortOrdersByNumber(orders, ascending = true) {
  const result = orders.map((order) => ({ ...order }));
  const n = result.length;
  let comparisons = 0;
  let shifts = 0;

  for (let i = 1; i < n; i += 1) {
    const key = result[i];
    let j = i - 1;

    while (j >= 0) {
      comparisons += 1;
      const shouldShift = ascending
        ? result[j].orderNumber > key.orderNumber
        : result[j].orderNumber < key.orderNumber;

      if (!shouldShift) break;
      result[j + 1] = result[j];
      shifts += 1;
      j -= 1;
    }
    result[j + 1] = key;
  }

  return {
    sorted: result,
    metrics: { comparisons, shifts, n },
  };
}

module.exports = {
  linearSearchFoodByCode,
  linearSearchFoodByName,
  linearSearchOrderByNumber,
  bubbleSortFoodByPrice,
  bubbleSortFoodByName,
  insertionSortOrdersByAmount,
  insertionSortOrdersByNumber,
};
