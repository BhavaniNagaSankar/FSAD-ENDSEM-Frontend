import Sidebar from '../components/layout/Sidebar';
import Navbar from '../components/layout/Navbar';
import { BarChart3, TrendingUp, Download, Users, Calendar } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { formatNumber } from '../utils/helpers.jsx';
import { useEffect, useState } from 'react';
import api from '../api';

export default function AdminAnalytics() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      setError('');

      try {
        const [downloadsResponse, usersResponse] = await Promise.all([
          api.get('/api/analytics/downloads?period=monthly'),
          api.get('/api/analytics/users')
        ]);

        const downloads = Array.isArray(downloadsResponse.data) ? downloadsResponse.data : [];
        const users = Array.isArray(usersResponse.data) ? usersResponse.data : [];

        const userMap = new Map(users.map((item) => [item.name, item.users || 0]));
        const merged = downloads.map((item) => ({
          name: item.name,
          downloads: Number(item.downloads || 0),
          users: Number(userMap.get(item.name) || 0)
        }));

        setData(merged);
      } catch (err) {
        console.error('Failed to fetch analytics:', err?.response?.data || err?.message || err);
        setError('Failed to load analytics');
        setData([]);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex">
      <Sidebar role="admin" />
      <main className="flex-1 lg:ml-[260px] min-h-screen flex flex-col">
        <Navbar />
        <div className="p-6 lg:p-10 max-w-7xl mx-auto w-full space-y-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-rose-100 rounded-2xl flex items-center justify-center text-rose-600">
              <BarChart3 size={24} />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Library Analytics</h1>
              <p className="text-gray-500">Deep dive into platform performance and user engagement</p>
            </div>
          </div>

          {loading && <p className="text-gray-500">Loading analytics...</p>}
          {!!error && <p className="text-red-500">{error}</p>}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white p-8 rounded-[32px] border border-gray-100 shadow-sm">
              <h3 className="text-xl font-bold text-gray-900 mb-8">Growth Overview</h3>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data}>
                    <defs>
                      <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#9CA3AF', fontSize: 12 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#9CA3AF', fontSize: 12 }} />
                    <Tooltip />
                    <Area type="monotone" dataKey="users" stroke="#6366f1" fillOpacity={1} fill="url(#colorUsers)" strokeWidth={3} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white p-8 rounded-[32px] border border-gray-100 shadow-sm">
              <h3 className="text-xl font-bold text-gray-900 mb-8">Download Activity</h3>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#9CA3AF', fontSize: 12 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#9CA3AF', fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="downloads" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
