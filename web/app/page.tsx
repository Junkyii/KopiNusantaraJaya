'use client';
import { Shell } from './components/shell';
import { DashboardContent } from './components/dashboard';

export default function Home() {
  return <Shell active="Dashboard"><DashboardContent /></Shell>;
}
