"use client";
import { useEffect, useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther, formatEther, keccak256, toBytes } from "viem";
import { ConnectButton } from "./ConnectButton";

const ADDR = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "0x0") as `0x${string}`;
const ABI = [
  { name: "create", type: "function", stateMutability: "payable", inputs: [{ name: "question", type: "string" }, { name: "answerHash", type: "bytes32" }, { name: "entryFee", type: "uint256" }], outputs: [] },
  { name: "answer", type: "function", stateMutability: "payable", inputs: [{ name: "id", type: "uint256" }, { name: "ans", type: "string" }], outputs: [] },
  { name: "getQuiz", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "creator", type: "address" }, { name: "question", type: "string" }, { name: "answerHash", type: "bytes32" }, { name: "reward", type: "uint256" }, { name: "entryFee", type: "uint256" }, { name: "pool", type: "uint256" }, { name: "solved", type: "bool" }, { name: "winner", type: "address" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "totalQuizzes", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;
const fmt = (a: string) => `${a.slice(0,6)}...${a.slice(-4)}`;

export default function App() {
  const { address, isConnected } = useAccount();
  const [tab, setTab] = useState<"play"|"create">("play");
  const [viewId, setViewId] = useState("0");
  const [ans, setAns] = useState("");
  const [form, setForm] = useState({ question: "", answer: "", reward: "10", fee: "1" });
  const { data: total, refetch: rTotal } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalQuizzes" });
  const { data: q, refetch: rQ } = useReadContract({ address: ADDR, abi: ABI, functionName: "getQuiz", args: [BigInt(viewId||"0")] });
  const { writeContract, data: txHash, isPending, reset } = useWriteContract();
  const { isSuccess, isLoading: isConfirming } = useWaitForTransactionReceipt({ hash: txHash, query: { enabled: !!txHash } });
  useEffect(() => { if(!isSuccess) return; rTotal(); rQ(); reset(); setAns(""); setForm({question:"",answer:"",reward:"10",fee:"1"}); setTab("play"); }, [isSuccess]); // eslint-disable-line
  const busy = isPending || isConfirming;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3"><span className="text-2xl">🧠</span><span className="font-bold text-lg">Arc Quiz</span><span className="text-xs bg-purple-500/20 text-purple-400 border border-purple-500/30 px-2 py-0.5 rounded-full">{total?.toString() ?? "0"} quizzes</span></div>
        <ConnectButton />
      </header>
      <main className="flex-1 max-w-xl mx-auto w-full px-4 py-8 space-y-6">
        <div className="text-center"><h1 className="text-4xl font-extrabold bg-gradient-to-br from-purple-400 to-pink-500 bg-clip-text text-transparent">Quiz 🧠</h1><p className="text-gray-400 text-sm mt-1">Answer correctly, win the prize pool</p></div>
        {busy && <div className="text-center text-sm text-purple-400 bg-purple-500/10 border border-purple-500/20 rounded-xl py-3 animate-pulse">{isPending ? "Confirm in wallet..." : "Processing..."}</div>}
        <div className="flex gap-2">{(["play","create"] as const).map(t => <button key={t} onClick={() => setTab(t)} className={`flex-1 py-2 rounded-xl text-sm font-semibold capitalize transition-all ${tab===t?"bg-purple-500 text-white":"bg-gray-800 text-gray-400 hover:bg-gray-700"}`}>{t==="create"?"Create Quiz":"Play"}</button>)}</div>
        {tab === "create" && <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Question</label><input value={form.question} onChange={e=>setForm(f=>({...f,question:e.target.value}))} placeholder="What is 2+2?" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-purple-500" /></div>
          <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Answer (hashed on-chain)</label><input value={form.answer} onChange={e=>setForm(f=>({...f,answer:e.target.value}))} placeholder="4" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-purple-500" /></div>
          <div className="grid grid-cols-2 gap-3"><div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Reward (USDC)</label><input value={form.reward} onChange={e=>setForm(f=>({...f,reward:e.target.value}))} type="number" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-purple-500" /></div><div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Entry Fee (USDC)</label><input value={form.fee} onChange={e=>setForm(f=>({...f,fee:e.target.value}))} type="number" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-purple-500" /></div></div>
          <button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"create",args:[form.question,keccak256(toBytes(form.answer.toLowerCase().trim())),parseEther(form.fee||"0")],value:parseEther(form.reward||"0")})} disabled={!isConnected||busy||!form.question||!form.answer} className="w-full py-3 font-bold rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:opacity-90 disabled:opacity-40">{busy?"...":"Create Quiz 🧠"}</button>
        </div>}
        {tab === "play" && <div className="space-y-4">
          <input value={viewId} onChange={e=>setViewId(e.target.value)} placeholder="Quiz ID" type="number" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-purple-500" />
          {q && <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
            <div className="flex justify-between items-start"><h3 className="font-bold text-lg">{q.question}</h3><span className={`text-xs px-2 py-1 rounded-full font-semibold ${q.solved?"bg-gray-700 text-gray-400":"bg-purple-500/20 text-purple-400"}`}>{q.solved?"Solved":"Open"}</span></div>
            <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-4 text-center"><div className="text-xs text-purple-400">Prize Pool</div><div className="text-3xl font-black text-purple-300">{formatEther(q.pool)} USDC</div></div>
            <p className="text-xs text-gray-500 text-center">Entry fee: {formatEther(q.entryFee)} USDC · by {fmt(q.creator)}</p>
            {q.solved ? <div className="text-center text-green-400 text-sm font-semibold">🏆 Won by {fmt(q.winner)}</div> : <div className="space-y-2">
              <input value={ans} onChange={e=>setAns(e.target.value)} placeholder="Your answer" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-purple-500" />
              <button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"answer",args:[BigInt(viewId),ans.toLowerCase().trim()],value:q.entryFee})} disabled={!isConnected||busy||!ans} className="w-full py-3 bg-purple-500 text-white font-bold rounded-xl hover:bg-purple-400 disabled:opacity-40">{busy?"...":`Submit Answer (${formatEther(q.entryFee)} USDC)`}</button>
            </div>}
          </div>}
        </div>}
      </main>
      <footer className="border-t border-gray-800 py-4 text-center text-gray-600 text-xs">Built on <a href="https://arc.network" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:underline">Arc Network</a></footer>
    </div>
  );
}
