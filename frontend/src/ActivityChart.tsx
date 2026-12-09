import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export default function ActivityChart({ days }: { days: { day: string; scans: number }[] }) {
  return <div className="chart" aria-label={days.map(day => day.day + ': ' + day.scans).join(', ')}>
    <ResponsiveContainer width="100%" height={215}><AreaChart data={days} margin={{ top: 15, right: 15, bottom: 6, left: -20 }}>
      <defs><linearGradient id="activityFill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#409565" stopOpacity={0.35} /><stop offset="100%" stopColor="#409565" stopOpacity={0.02} />
      </linearGradient></defs>
      <CartesianGrid vertical={false} stroke="#edf1eb" /><XAxis dataKey="day" tickLine={false} axisLine={false} />
      <YAxis allowDecimals={false} tickLine={false} axisLine={false} /><Tooltip />
      <Area type="monotone" dataKey="scans" name="Predictions" stroke="#34734e" strokeWidth={2.5} fill="url(#activityFill)" />
    </AreaChart></ResponsiveContainer>
  </div>
}
