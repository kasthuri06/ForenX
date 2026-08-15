'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard, FolderOpen, ChevronLeft, ChevronRight,
  LogOut, User, ChevronDown, ChevronUp
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';
import { useState } from 'react';
import { apiClient } from '@/lib/api';
import { motion } from 'framer-motion';
import { ForenXLogo } from '@/components/brand/forenx-logo';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, clearAuth } = useAuthStore();
  const [casesExpanded, setCasesExpanded] = useState(pathname.startsWith('/cases'));

  const handleLogout = async () => {
    try { await apiClient.logout(); } catch {}
    clearAuth();
    router.push('/login');
  };

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/');

  const NavItem = ({ href, icon: Icon, label }: { href: string; icon: any; label: string }) => (
    <Link
      href={href}
      className={cn(
        'flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors group relative',
        isActive(href)
          ? 'bg-accent text-accent-foreground font-medium'
          : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
      )}
      title={collapsed ? label : undefined}
    >
      <Icon className="w-4 h-4 flex-shrink-0" />
      {!collapsed && <span className="flex-1">{label}</span>}
      {collapsed && (
        <div className="absolute left-full ml-2 px-2 py-1 bg-popover text-popover-foreground border border-border text-xs rounded shadow-md whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none z-50">
          {label}
        </div>
      )}
    </Link>
  );

  return (
    <motion.aside
      animate={{ width: collapsed ? 64 : 220 }}
      transition={{ duration: 0.2, ease: 'easeInOut' }}
      className="relative flex flex-col h-full bg-card border-r border-border overflow-hidden flex-shrink-0"
    >
      {/* Logo */}
      <div className="flex items-center gap-2 px-3 py-3.5 border-b border-border">
        {collapsed ? (
          <div className="mx-auto">
            <ForenXLogo size={30} />
          </div>
        ) : (
          <div className="flex items-center gap-2 min-w-0">
            <ForenXLogo size={30} showText />
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
        <NavItem href="/dashboard" icon={LayoutDashboard} label="Dashboard" />

        {/* Cases */}
        {collapsed ? (
          <NavItem href="/cases" icon={FolderOpen} label="Cases" />
        ) : (
          <div>
            <button
              onClick={() => setCasesExpanded(p => !p)}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors',
                pathname.startsWith('/cases')
                  ? 'bg-accent text-accent-foreground font-medium'
                  : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
              )}
            >
              <FolderOpen className="w-4 h-4 flex-shrink-0" />
              <span className="flex-1 text-left">Cases</span>
              {casesExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
            {casesExpanded && (
              <div className="ml-7 mt-0.5 space-y-0.5 border-l border-border pl-3">
                {[
                  { href: '/cases', label: 'All Cases' },
                  { href: '/cases?status=pending', label: 'Pending' },
                  { href: '/cases?status=under_review', label: 'Under Review' },
                  { href: '/cases?status=active', label: 'Active' },
                  { href: '/cases?status=closed', label: 'Closed' },
                ].map(item => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="block text-xs text-muted-foreground hover:text-foreground py-1 transition-colors"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </nav>

      {/* Bottom */}
      <div className="px-2 pb-3 pt-2 border-t border-border space-y-0.5">
        {!collapsed && user && (
          <div className="px-3 py-2 mb-1">
            <p className="text-xs font-medium text-foreground truncate">{user.full_name}</p>
            <p className="text-xs text-muted-foreground capitalize truncate">{user.role?.replace('_', ' ')}</p>
          </div>
        )}
        <NavItem href="/profile" icon={User} label="Profile" />
        <button
          onClick={handleLogout}
          title={collapsed ? 'Logout' : undefined}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm text-muted-foreground hover:bg-accent/60 hover:text-destructive transition-colors group relative"
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          {!collapsed && <span>Logout</span>}
          {collapsed && (
            <div className="absolute left-full ml-2 px-2 py-1 bg-popover text-popover-foreground border border-border text-xs rounded shadow-md whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none z-50">
              Logout
            </div>
          )}
        </button>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={onToggle}
        className="absolute -right-3 top-16 w-6 h-6 rounded-full bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground z-10 shadow-sm"
      >
        {collapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
      </button>
    </motion.aside>
  );
}
