"use client";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Point = { name: string; score: number };

export function ScoreBars({ data, label }: { data: Point[]; label: string }) {
  return (
    <div role="img" aria-label={`${label}: ${data.map((d) => `${d.name} ${d.score}`).join(", ")}`}>
      <ResponsiveContainer width="100%" height={data.length * 36 + 40}>
        <BarChart data={data} layout="vertical">
          <XAxis type="number" domain={[0, 100]} tick={{ fill: "currentColor" }} />
          <YAxis type="category" dataKey="name" width={140} tick={{ fill: "currentColor" }} />
          <Tooltip />
          <Bar dataKey="score" fill="currentColor" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ScoreTrend({ data }: { data: Point[] }) {
  return (
    <div role="img" aria-label={`Overall score over time: ${data.map((d) => `${d.name} ${d.score}`).join(", ")}`}>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data}>
          <CartesianGrid strokeOpacity={0.15} />
          <XAxis dataKey="name" tick={{ fill: "currentColor" }} />
          <YAxis domain={[0, 100]} tick={{ fill: "currentColor" }} />
          <Tooltip />
          <Line dataKey="score" stroke="currentColor" strokeWidth={2} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
