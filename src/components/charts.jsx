import {
  AreaChart,
  Area,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { levels, colors, dist } from '../services/model'
import { Panel, Select, Empty } from './ui'
import { useState } from 'react'
import { useW } from '../services/workspace'
export function Distribution({ rows, click }) {
  const values = dist(rows),
    [hover, set] = useState(null)
  const list = levels.map((name, i) => ({ name, value: values[i], fill: colors[i] }))
  return (
    <Panel title="Findings by severity" className="severity">
      {rows.length ? (
        <div className="distribution">
          <div className="donut">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={list.filter((v) => v.value)}
                  dataKey="value"
                  innerRadius="73%"
                  outerRadius="98%"
                  startAngle={90}
                  endAngle={-270}
                  paddingAngle={2}
                  stroke="none"
                  cornerRadius={3}
                  isAnimationActive={false}
                  onMouseEnter={(x) => set(levels.indexOf(x.name))}
                  onMouseLeave={() => set(null)}
                  onClick={(x) => click?.(x.name)}
                  style={{ cursor: click ? 'pointer' : 'default' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div>
              <strong>{hover === null ? rows.length : values[hover]}</strong>
              <span>{levels[hover] || 'Total findings'}</span>
            </div>
          </div>
          <div className="legend">
            {list.map((x, i) => (
              <button
                key={x.name}
                disabled={!click}
                onMouseEnter={() => set(i)}
                onMouseLeave={() => set(null)}
                onClick={() => click?.(x.name)}
              >
                <i className="dot" style={{ background: x.fill }} />
                {x.name}
                <b>{x.value}</b>
                <span>{Math.round((x.value / rows.length) * 100)}%</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <Empty>No findings in this selection</Empty>
      )}
    </Panel>
  )
}
export function ActivityChart({ data }) {
  const [metric, set] = useState('Assessments'),
    { pref } = useW()
  return (
    <Panel
      title="Assessment activity"
      action={
        <Select
          label="Activity metric"
          options={['Assessments', 'Findings', 'Assets']}
          value={metric}
          onChange={set}
        />
      }
    >
      <div className="chartkey">
        <span>
          <i className="dot accent" />
          {metric}
        </span>
        <span>
          <i className="dot blue" />
          {metric === 'Findings' ? 'Resolved' : 'Findings'}
        </span>
      </div>
      <div className="activitychart">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 18, bottom: 0, left: -14 }}>
            <defs>
              {['var(--accent)', '#60a5fa'].map((color, i) => (
                <linearGradient key={i} id={'fill' + i} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.26} />
                  <stop offset="100%" stopColor={color} stopOpacity={0.01} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="4 4" />
            <XAxis
              dataKey="date"
              tickMargin={9}
              minTickGap={30}
              axisLine={false}
              tickLine={false}
              stroke="var(--secondary)"
              fontSize={11}
            />
            <YAxis
              axisLine={false}
              allowDecimals={false}
              tickLine={false}
              stroke="var(--secondary)"
              fontSize={11}
            />
            <Tooltip
              contentStyle={{
                background: 'var(--raised)',
                border: '1px solid var(--line)',
                borderRadius: 7,
                fontSize: 12,
              }}
              cursor={{ stroke: 'var(--secondary)' }}
            />
            {[metric === 'Findings' ? 'Resolved' : 'Findings', metric].map((n, i) => (
              <Area
                key={n}
                isAnimationActive={
                  !pref.reduce && !matchMedia('(prefers-reduced-motion: reduce)').matches
                }
                animationDuration={400}
                type="monotone"
                dataKey={n}
                stroke={i ? 'var(--accent)' : '#60a5fa'}
                strokeWidth={2.2}
                fill={'url(#fill' + (1 - i) + ')'}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  )
}
export function Spark({ values, color }) {
  const max = Math.max(...values, 1),
    points = values.map((n, i) => (i * 80) / (values.length - 1) + ',' + (26 - (23 * n) / max)).join(' ')
  return (
    <svg className="spark" viewBox="0 0 80 30" style={{ color }}>
      <polygon points={'0,30 ' + points + ' 80,30'} fill="currentColor" opacity=".09" />
      <polyline
        stroke="currentColor"
        strokeWidth="1.8"
        fill="none"
        points={points}
        strokeLinejoin="round"
      />
    </svg>
  )
}
export function Bars({ title, rows, field }) {
  const items = Object.entries(
    rows.reduce((o, r) => {
      o[r[field]] = (o[r[field]] || 0) + 1
      return o
    }, Object.create(null))
  ).sort((a, b) => b[1] - a[1])
  return (
    <Panel title={title}>
      <div className="pad pt-0 stack">
        {items.length ? (
          items.map(([n, num]) => (
            <div key={n}>
              <div className="bar">
                <span>{n}</span>
                <b>{num}</b>
              </div>
              <div className="track">
                <div style={{ width: (num / rows.length) * 100 + '%' }} />
              </div>
            </div>
          ))
        ) : (
          <Empty />
        )}
      </div>
    </Panel>
  )
}
