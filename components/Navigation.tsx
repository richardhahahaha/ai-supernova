'use client'
import { useRouter } from 'next/navigation'
import { Home, FileText, Settings, List, LogOut, Activity } from 'lucide-react'

export default function Navigation() {
  const router = useRouter()
  return (
    <nav className="bg-white shadow-sm border-b p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="w-6 h-6 text-blue-600" />
          <h1 className="text-lg font-bold">AI超新星</h1>
        </div>
        <div className="flex gap-2">
          <button onClick={() => router.push('/')} className="px-3 py-1 rounded hover:bg-gray-100">Dashboard</button>
          <button onClick={() => router.push('/company')} className="px-3 py-1 rounded hover:bg-gray-100">公司</button>
          <button onClick={() => router.push('/missions')} className="px-3 py-1 rounded hover:bg-gray-100">任务</button>
        </div>
      </div>
    </nav>
  )
}
