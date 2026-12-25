import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Link2,
  Layers,
  ListOrdered,
  GitBranch,
  Network,
  Search,
  ArrowUpDown,
  RotateCcw,
  Play,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api';
import { formatINR } from '../../utils/format';
import { Badge, Card, ErrorState, LoadingState } from '../../components/UI';

const STATION_COORDS = {
  'Billing Desk': { x: 80, y: 165 },
  'Beverage Counter': { x: 230, y: 60 },
  'Burger Station': { x: 230, y: 165 },
  'Snack Counter': { x: 230, y: 270 },
  'Pizza Station': { x: 390, y: 110 },
  'Dosa Counter': { x: 390, y: 225 },
  'Chinese Wok': { x: 540, y: 110 },
  'Meals Counter': { x: 540, y: 225 },
  'Pickup & Delivery Counter': { x: 690, y: 165 },
};

export default function AdminDsaLabPage() {
  const [activeTab, setActiveTab] = useState('structures');
  const [bstQuery, setBstQuery] = useState('');
  const [bstResult, setBstResult] = useState(null);

  const [graphStart, setGraphStart] = useState('Billing Desk');
  const [graphMode, setGraphMode] = useState('bfs');
  const [graphResult, setGraphResult] = useState(null);

  const [sortAlgo, setSortAlgo] = useState('bubble');
  const [sortOrder, setSortOrder] = useState('asc');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [algoResult, setAlgoResult] = useState(null);

  const { data: overview, isLoading, isError, refetch } = useQuery({
    queryKey: ['dsa-overview'],
    queryFn: async () => (await api.get('/dsa/overview')).data.data,
  });

  const handleBstSearch = async (e) => {
    e.preventDefault();
    if (!bstQuery.trim()) return;
    try {
      const res = await api.get(`/dsa/bst/search/${bstQuery.trim()}`);
      setBstResult(res.data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleGraphRun = async (mode) => {
    setGraphMode(mode);
    try {
      const res = await api.get(`/dsa/graph/traverse?start=${encodeURIComponent(graphStart)}&mode=${mode}`);
      setGraphResult(res.data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleAlgoRun = async (e) => {
    e?.preventDefault();
    try {
      const params = new URLSearchParams({ algo: sortAlgo, order: sortOrder, q: searchKeyword });
      const res = await api.get(`/dsa/search-sort?${params.toString()}`);
      setAlgoResult(res.data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleStackUndo = async () => {
    try {
      const res = await api.post('/dsa/undo');
      toast.success(res.data.message);
      refetch();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (isLoading) return <LoadingState message="Hydrating live Data Structures from PostgreSQL..." />;
  if (isError) return <ErrorState message="Failed to load DSA Lab." onRetry={refetch} />;

  const adjList = overview?.graph?.adjacencyList || {};
  const activeTraversal = graphResult?.traversalOrder || overview?.graph?.defaultBfs?.traversalOrder || [];

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-800 bg-[#101114] p-6 text-white shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF7139]/15 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#F6B94A]">
              MCA Data Structures &amp; Algorithms Architecture
            </span>
            <h1 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              THE ALGORITHMS BEHIND THE EXPERIENCE
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-300">
              Interactive visualization of all 11 live data structures &amp; algorithms powered by PostgreSQL records.
            </p>
          </div>
          <button
            onClick={() => refetch()}
            className="rounded-xl bg-[#FF7139] px-4 py-2 text-xs font-bold text-white hover:bg-[#e55f2a] transition"
          >
            Sync Live DB Data
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {[
            ['Arrays', 'O(1) lookup'],
            ['Linked List', 'O(1) tail'],
            ['FIFO Queue', 'O(1) enqueue'],
            ['Priority Queue', 'O(n) insert'],
            ['LIFO Stack', 'O(1) push/pop'],
            ['BST Index', 'O(h) search'],
            ['Linear Search', 'O(n) scan'],
            ['Bubble Sort', 'O(n^2)'],
            ['Insertion Sort', 'O(n^2)'],
            ['Graph (Adj List)', 'O(V+E)'],
            ['BFS / DFS', 'Shortest hop'],
          ].map(([algo, comp]) => (
            <div key={algo} className="rounded-xl border border-white/10 bg-[#181A20] px-3 py-2">
              <p className="text-[11px] font-bold text-white truncate">{algo}</p>
              <p className="text-[10px] font-mono text-[#F6B94A]">{comp}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'structures', label: '1. Linked List, Queues & Undo Stack' },
          { id: 'bst', label: '2. Binary Search Tree (BST) Index' },
          { id: 'graph', label: '3. Counter Graph (BFS & DFS)' },
          { id: 'searchsort', label: '4. Linear Search, Bubble & Insertion Sort' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === t.id
                ? 'bg-orange-600 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'structures' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Singly Linked List */}
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold flex items-center gap-2 text-orange-600">
                <Link2 className="h-5 w-5" /> {overview.linkedList.name}
              </h2>
              <Badge className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {overview.linkedList.count} active nodes
              </Badge>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">{overview.linkedList.purpose}</p>
            <div className="text-[11px] font-mono bg-slate-50 p-2.5 rounded-xl dark:bg-slate-800">
              Time: Append {overview.linkedList.timeComplexity.append} | Delete {overview.linkedList.timeComplexity.delete} | Space: {overview.linkedList.spaceComplexity}
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {overview.linkedList.nodes.length === 0 ? (
                <span className="text-xs text-slate-400">Head → NULL (No active orders)</span>
              ) : (
                overview.linkedList.nodes.map((node, idx) => (
                  <motion.div
                    key={node.id}
                    initial={{ opacity: 0, x: -14, scale: 0.9 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={{ delay: idx * 0.06, type: 'spring', stiffness: 260 }}
                    className="flex items-center gap-1.5"
                  >
                    <div className="rounded-xl border border-orange-300 bg-orange-50 px-3 py-2 text-xs shadow-sm dark:border-orange-900 dark:bg-orange-950/40">
                      <p className="font-extrabold">#{node.orderNumber}</p>
                      <p className="text-[11px]">{node.customerName}</p>
                      <p className="text-[10px] text-slate-500">{node.status}</p>
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-400">
                      {node.nextOrderNumber ? '→' : '→ NULL'}
                    </span>
                  </motion.div>
                ))
              )}
            </div>
          </Card>

          {/* FIFO Queue */}
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold flex items-center gap-2 text-blue-600">
                <ListOrdered className="h-5 w-5" /> {overview.fifoQueue.name}
              </h2>
              <Badge className="bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                Size: {overview.fifoQueue.size}
              </Badge>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">{overview.fifoQueue.purpose}</p>
            <div className="text-[11px] font-mono bg-slate-50 p-2.5 rounded-xl dark:bg-slate-800">
              Enqueue: {overview.fifoQueue.timeComplexity.enqueue} | Dequeue: {overview.fifoQueue.timeComplexity.dequeue} | Peek: {overview.fifoQueue.timeComplexity.peek}
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {overview.fifoQueue.items.length === 0 ? (
                <p className="text-xs text-slate-400">Queue is empty.</p>
              ) : (
                overview.fifoQueue.items.map((q) => (
                  <div key={q.id} className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-800">
                    <span>
                      <strong className="text-blue-600">Pos #{q.position}</strong> · Order #{q.orderNumber} ({q.customerName})
                    </span>
                    <span className="font-semibold">{q.status}</span>
                  </div>
                ))
              )}
            </div>
          </Card>

          {/* Priority Queue */}
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold flex items-center gap-2 text-amber-600">
                <ArrowUpDown className="h-5 w-5" /> {overview.priorityQueue.name}
              </h2>
              <Badge className="bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                Size: {overview.priorityQueue.size}
              </Badge>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">{overview.priorityQueue.purpose}</p>
            <div className="text-[11px] font-mono bg-slate-50 p-2.5 rounded-xl dark:bg-slate-800">
              Enqueue: {overview.priorityQueue.timeComplexity.enqueue} | Dequeue: {overview.priorityQueue.timeComplexity.dequeue} | Space: {overview.priorityQueue.spaceComplexity}
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {overview.priorityQueue.items.length === 0 ? (
                <p className="text-xs text-slate-400">Priority queue is empty.</p>
              ) : (
                overview.priorityQueue.items.map((pq) => (
                  <div key={pq.id} className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-800">
                    <span>
                      <strong>#{pq.rank}</strong> · Order #{pq.orderNumber} ({pq.customerName})
                    </span>
                    <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                      Rank {pq.priority} ({pq.priorityLabel})
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </Card>

          {/* LIFO Undo Stack */}
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold flex items-center gap-2 text-slate-700 dark:text-slate-200">
                <Layers className="h-5 w-5" /> {overview.stack.name}
              </h2>
              <button
                onClick={handleStackUndo}
                className="inline-flex items-center gap-1.5 rounded-xl bg-navy-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-navy-800"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Safe Stack Pop (Undo)
              </button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {overview.stack.purpose} Paid financial records are protected from unlogged reversal.
            </p>
            <div className="text-[11px] font-mono bg-slate-50 p-2.5 rounded-xl dark:bg-slate-800">
              Push: O(1) | Pop: O(1) | Peek: O(1) | Space: O(n)
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {overview.stack.items.length === 0 ? (
                <p className="text-xs text-slate-400">Action stack is currently empty.</p>
              ) : (
                overview.stack.items.map((st, idx) => (
                  <div key={idx} className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-800">
                    <div>
                      <span className="font-mono font-bold text-orange-600 mr-2">[{st.stackPosition}]</span>
                      <span>{st.description}</span>
                    </div>
                    {st.isFinancial && (
                      <Badge className="bg-rose-100 text-rose-700">Paid Guard</Badge>
                    )}
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'bst' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="p-5 lg:col-span-5 space-y-4">
            <h2 className="text-base font-extrabold flex items-center gap-2 text-purple-600">
              <GitBranch className="h-5 w-5" /> {overview.bst.name}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">{overview.bst.purpose}</p>
            <div className="text-[11px] font-mono bg-slate-50 p-2.5 rounded-xl dark:bg-slate-800">
              Tree Height: {overview.bst.height} | Search: {overview.bst.timeComplexity.search} | Inorder: O(n)
            </div>

            <form onSubmit={handleBstSearch} className="flex gap-2">
              <input
                type="number"
                value={bstQuery}
                onChange={(e) => setBstQuery(e.target.value)}
                placeholder="Enter Order # (e.g. 503)"
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
              <button type="submit" className="rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white hover:bg-purple-700">
                Search BST
              </button>
            </form>

            <div>
              <p className="text-xs font-bold text-slate-500 mb-1">Inorder Sorted Keys (Ascending):</p>
              <div className="flex flex-wrap gap-1.5">
                {overview.bst.inorderKeys.map((k) => (
                  <button
                    key={k}
                    onClick={() => {
                      setBstQuery(String(k));
                    }}
                    className="rounded-lg bg-purple-50 px-2.5 py-1 font-mono text-xs font-bold text-purple-700 hover:bg-purple-100 dark:bg-purple-950/50 dark:text-purple-300"
                  >
                    #{k}
                  </button>
                ))}
              </div>
            </div>
          </Card>

          <Card className="p-5 lg:col-span-7 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              BST vs Linear Search Comparison Output
            </h3>
            {!bstResult ? (
              <p className="rounded-xl bg-slate-50 p-6 text-center text-xs text-slate-500 dark:bg-slate-800/60">
                Click an Order # key or enter an Order Number to compare BST logarithmic traversal vs Linear Search!
              </p>
            ) : (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-xl border border-purple-200 bg-purple-50/50 p-4 dark:border-purple-900 dark:bg-purple-950/20">
                    <p className="font-bold text-purple-700 dark:text-purple-300">Binary Search Tree</p>
                    <p className="mt-1 text-lg font-extrabold">{bstResult.bst.comparisons} comparison(s)</p>
                    <p className="text-[11px] text-slate-500">{bstResult.bst.complexity}</p>
                    <p className="mt-2 font-mono text-[11px]">
                      Path: {bstResult.bst.path.map((p) => `${p.orderNumber} (${p.direction})`).join(' → ')}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/50">
                    <p className="font-bold text-slate-700 dark:text-slate-200">Linear Search</p>
                    <p className="mt-1 text-lg font-extrabold">{bstResult.linearComparison.comparisons} comparison(s)</p>
                    <p className="text-[11px] text-slate-500">{bstResult.linearComparison.complexity}</p>
                    <p className="mt-2 text-[11px]">Indexed Dataset Size: {bstResult.totalIndexedOrders} orders</p>
                  </div>
                </div>

                {bstResult.bst.order ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900 dark:bg-emerald-950/20">
                    <p className="font-bold text-emerald-700 dark:text-emerald-300">
                      Found Order #{bstResult.bst.order.orderNumber} — {bstResult.bst.order.customerName}
                    </p>
                    <p className="mt-1">
                      Amount: {formatINR(bstResult.bst.order.totalAmount)} · Status: {bstResult.bst.order.status}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-700">
                    Order #{bstResult.queryOrderNumber} was not found in BST.
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>
      )}

      {activeTab === 'graph' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="p-5 lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-extrabold flex items-center gap-2 text-sky-600">
                <Network className="h-5 w-5" /> Food Counter Network Graph (BFS & DFS)
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={graphStart}
                  onChange={(e) => setGraphStart(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                >
                  {Object.keys(adjList).map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <button
                  onClick={() => handleGraphRun('bfs')}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold text-white ${graphMode === 'bfs' ? 'bg-sky-600' : 'bg-slate-600'}`}
                >
                  Run BFS
                </button>
                <button
                  onClick={() => handleGraphRun('dfs')}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold text-white ${graphMode === 'dfs' ? 'bg-purple-600' : 'bg-slate-600'}`}
                >
                  Run DFS
                </button>
              </div>
            </div>

            {/* Interactive SVG Network Diagram */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950 overflow-x-auto">
              <svg viewBox="0 0 770 330" className="w-full min-w-[600px] h-72">
                {Object.entries(adjList).map(([from, neighbors]) =>
                  neighbors.map((to) => {
                    const p1 = STATION_COORDS[from];
                    const p2 = STATION_COORDS[to];
                    if (!p1 || !p2 || from > to) return null;
                    return (
                      <line
                        key={`${from}-${to}`}
                        x1={p1.x}
                        y1={p1.y}
                        x2={p2.x}
                        y2={p2.y}
                        stroke="#94a3b8"
                        strokeWidth="2.5"
                      />
                    );
                  })
                )}

                {Object.entries(STATION_COORDS).map(([name, pos]) => {
                  const stepIdx = activeTraversal.indexOf(name);
                  const visited = stepIdx !== -1;
                  return (
                    <g key={name}>
                      {visited && (
                        <motion.circle
                          cx={pos.x}
                          cy={pos.y}
                          r="22"
                          fill="none"
                          stroke="#ea580c"
                          strokeWidth="2"
                          initial={{ r: 22, opacity: 0.8 }}
                          animate={{ r: 34, opacity: 0 }}
                          transition={{ duration: 1.4, repeat: Infinity, delay: stepIdx * 0.15 }}
                        />
                      )}
                      <motion.circle
                        cx={pos.x}
                        cy={pos.y}
                        r="22"
                        initial={{ scale: 0.7 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: visited ? stepIdx * 0.08 : 0, type: 'spring' }}
                        fill={visited ? '#ea580c' : '#1e3a5f'}
                        stroke="#ffffff"
                        strokeWidth="2.5"
                      />
                      {visited && (
                        <text x={pos.x} y={pos.y + 4} textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="bold">
                          #{stepIdx + 1}
                        </text>
                      )}
                      <text
                        x={pos.x}
                        y={pos.y + 36}
                        textAnchor="middle"
                        fill="currentColor"
                        className="text-[10px] font-bold fill-slate-700 dark:fill-slate-200"
                      >
                        {name}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </Card>

          <Card className="p-5 lg:col-span-4 space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              {graphResult?.algorithm || 'BFS Traversal'} Result
            </h3>
            <div className="text-[11px] font-mono bg-slate-50 p-2.5 rounded-xl dark:bg-slate-800">
              Time: O(V + E) | Space: O(V)
            </div>
            <div className="space-y-1.5 max-h-64 overflow-y-auto text-xs">
              {activeTraversal.map((stn, i) => (
                <div key={stn} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-1.5 dark:bg-slate-800/60">
                  <span className="font-mono font-bold text-orange-600">Step {i + 1}</span>
                  <span className="font-semibold">{stn}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'searchsort' && (
        <div className="space-y-6">
          <Card className="p-5">
            <form onSubmit={handleAlgoRun} className="flex flex-wrap items-end gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">Algorithm</label>
                <select
                  value={sortAlgo}
                  onChange={(e) => setSortAlgo(e.target.value)}
                  className="mt-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="bubble">Bubble Sort (Food Prices)</option>
                  <option value="insertion">Insertion Sort (Orders by Amount)</option>
                  <option value="linear">Linear Search (Menu Items)</option>
                </select>
              </div>

              {sortAlgo === 'linear' ? (
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-xs font-bold uppercase text-slate-500">Search Keyword or Food Code</label>
                  <input
                    value={searchKeyword}
                    onChange={(e) => setSearchKeyword(e.target.value)}
                    placeholder="e.g. Pizza or 103"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500">Direction</label>
                  <select
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    className="mt-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="asc">Ascending (Low → High)</option>
                    <option value="desc">Descending (High → Low)</option>
                  </select>
                </div>
              )}

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-5 py-2 text-xs font-bold text-white hover:bg-orange-700"
              >
                <Play className="h-3.5 w-3.5" /> Execute Algorithm
              </button>
            </form>
          </Card>

          {algoResult && (
            <Card className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-extrabold flex items-center gap-2">
                  <Search className="h-4 w-4 text-orange-500" /> {algoResult.algorithm}
                </h3>
                <div className="text-xs font-mono bg-slate-100 px-3 py-1 rounded-lg dark:bg-slate-800">
                  Time: {algoResult.timeComplexity} | Space: {algoResult.spaceComplexity}
                </div>
              </div>

              {algoResult.metrics && (
                <div className="flex flex-wrap gap-3 text-xs">
                  {Object.entries(algoResult.metrics).map(([k, v]) => (
                    <Badge key={k} className="bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                      {k}: {v}
                    </Badge>
                  ))}
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b dark:border-slate-800 text-slate-500">
                      <th className="py-2 px-3">Code / Order #</th>
                      <th className="py-2 px-3">Name / Customer</th>
                      <th className="py-2 px-3">Details</th>
                      <th className="py-2 px-3 text-right">Amount (INR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {(algoResult.output || []).map((row, idx) => (
                      <tr key={row.id || idx}>
                        <td className="py-2 px-3 font-bold">#{row.foodCode || row.orderNumber}</td>
                        <td className="py-2 px-3 font-semibold">{row.name || row.customerName}</td>
                        <td className="py-2 px-3 text-slate-500">{row.category || row.status}</td>
                        <td className="py-2 px-3 text-right font-bold text-orange-600">
                          {formatINR(row.price ?? row.totalAmount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
