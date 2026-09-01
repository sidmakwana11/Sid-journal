import React, { useState, useEffect, useRef } from 'react';
import { Search, ChevronDown, Server, Check, Plus, Shield, Globe, Cpu, X } from 'lucide-react';
import { MT5ServerItem } from '../../types';

interface ServerDropdownProps {
  value: string;
  onChange: (serverName: string, brokerName?: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  style?: React.CSSProperties;
  id?: string;
}

export const ServerDropdown: React.FC<ServerDropdownProps> = ({
  value,
  onChange,
  placeholder = 'Search & select MT5 Server (Mandatory)...',
  required = true,
  disabled = false,
  style,
  id
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [servers, setServers] = useState<MT5ServerItem[]>([]);
  const [filteredServers, setFilteredServers] = useState<MT5ServerItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Load all servers once and on search
  useEffect(() => {
    if (window.tradingJournal?.mt5?.getServers) {
      setIsLoading(true);
      window.tradingJournal.mt5.getServers(searchTerm)
        .then((res) => {
          setServers(res || []);
          setFilteredServers(res || []);
        })
        .catch((err) => console.error('Failed fetching servers:', err))
        .finally(() => setIsLoading(false));
    }
  }, []);

  // Filter servers as user types
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredServers(servers);
      setHighlightedIndex(0);
      return;
    }

    const term = searchTerm.trim().toLowerCase();
    const filtered = servers.filter(
      (s) =>
        s.server.toLowerCase().includes(term) ||
        s.broker.toLowerCase().includes(term) ||
        (s.description && s.description.toLowerCase().includes(term))
    );

    setFilteredServers(filtered);
    setHighlightedIndex(0);
  }, [searchTerm, servers]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Keep highlighted item in view
  useEffect(() => {
    if (isOpen && listRef.current) {
      const items = listRef.current.querySelectorAll('.server-dropdown-item');
      if (items[highlightedIndex]) {
        (items[highlightedIndex] as HTMLElement).scrollIntoView({ block: 'nearest' });
      }
    }
  }, [highlightedIndex, isOpen]);

  const handleSelect = (item: MT5ServerItem | { server: string; broker?: string }) => {
    onChange(item.server, item.broker);
    setIsOpen(false);
    setSearchTerm('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        setIsOpen(true);
        e.preventDefault();
      }
      return;
    }

    const totalItems = filteredServers.length + (searchTerm && !hasExactMatch ? 1 : 0);

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1 < totalItems ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev - 1 >= 0 ? prev - 1 : totalItems - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (searchTerm && !hasExactMatch && highlightedIndex === 0) {
        handleSelect({ server: searchTerm.trim(), broker: 'Custom' });
      } else {
        const itemIdx = searchTerm && !hasExactMatch ? highlightedIndex - 1 : highlightedIndex;
        if (filteredServers[itemIdx]) {
          handleSelect(filteredServers[itemIdx]);
        }
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const hasExactMatch = filteredServers.some(
    (s) => s.server.toLowerCase() === searchTerm.trim().toLowerCase()
  );

  const selectedServerItem = servers.find((s) => s.server.toLowerCase() === (value || '').toLowerCase());

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%', ...style }}>
      {/* Control Display Button */}
      <div
        id={id}
        onClick={() => {
          if (!disabled) {
            setIsOpen(!isOpen);
            if (!isOpen) {
              setTimeout(() => inputRef.current?.focus(), 50);
            }
          }
        }}
        className="input"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: disabled ? 'not-allowed' : 'pointer',
          padding: '8px 12px',
          gap: '8px',
          borderColor: isOpen ? 'var(--accent-primary)' : value ? 'var(--border-color)' : 'var(--border-color)',
          boxShadow: isOpen ? '0 0 0 2px var(--accent-glow)' : 'none',
          background: 'var(--bg-input)',
          opacity: disabled ? 0.6 : 1,
          userSelect: 'none'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden', flex: 1 }}>
          <Server size={15} color={value ? 'var(--accent-primary)' : 'var(--text-muted)'} style={{ flexShrink: 0 }} />
          {value ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              <span className="mono" style={{ fontWeight: 800, color: 'var(--text-primary)', fontSize: '13px' }}>
                {value}
              </span>
              {selectedServerItem && (
                <span className="badge badge-neutral" style={{ fontSize: '10px', padding: '1px 6px' }}>
                  {selectedServerItem.broker}
                </span>
              )}
            </div>
          ) : (
            <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
              {placeholder} {required && <strong style={{ color: 'var(--loss)' }}>*</strong>}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {value && !disabled && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: '2px',
                display: 'flex',
                alignItems: 'center'
              }}
              title="Clear Server"
            >
              <X size={13} />
            </button>
          )}
          <ChevronDown
            size={15}
            color="var(--text-muted)"
            style={{
              transition: 'transform 0.2s ease',
              transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)'
            }}
          />
        </div>
      </div>

      {/* Dropdown Panel */}
      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            right: 0,
            zIndex: 9999,
            background: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
            boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45), 0 0 15px var(--accent-glow)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            maxHeight: '360px',
            animation: 'fadeIn 0.15s ease-out'
          }}
        >
          {/* Search Header */}
          <div
            style={{
              padding: '10px 12px',
              borderBottom: '1px solid var(--border-color)',
              background: 'var(--bg-card-alt)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <Search size={14} color="var(--accent-primary)" />
            <input
              ref={inputRef}
              type="text"
              placeholder="Type broker or server name (e.g. FTMO, IC Markets, Exness)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={handleKeyDown}
              style={{
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: 'var(--text-primary)',
                fontSize: '13px',
                width: '100%'
              }}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: '2px',
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* Server List */}
          <div
            ref={listRef}
            style={{
              overflowY: 'auto',
              flex: 1,
              maxHeight: '290px',
              padding: '6px'
            }}
          >
            {/* Custom Server option if user typed something unlisted */}
            {searchTerm.trim() && !hasExactMatch && (
              <div
                className="server-dropdown-item"
                onClick={() => handleSelect({ server: searchTerm.trim(), broker: 'Custom' })}
                style={{
                  padding: '9px 12px',
                  borderRadius: 'var(--radius-sm)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  background: highlightedIndex === 0 ? 'var(--accent-primary-subtle)' : 'transparent',
                  border: '1px dashed var(--accent-primary)',
                  marginBottom: '4px'
                }}
              >
                <div
                  style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '6px',
                    background: 'var(--accent-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#fff',
                    flexShrink: 0
                  }}
                >
                  <Plus size={14} />
                </div>
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--accent-primary)' }}>
                    Use custom server: &quot;{searchTerm.trim()}&quot;
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                    Press Enter to select custom MT5 server
                  </div>
                </div>
              </div>
            )}

            {filteredServers.length > 0 ? (
              filteredServers.map((item, idx) => {
                const isSelected = item.server.toLowerCase() === (value || '').toLowerCase();
                const actualIndex = searchTerm && !hasExactMatch ? idx + 1 : idx;
                const isHighlighted = highlightedIndex === actualIndex;

                const isPropFirm = item.category === 'Prop Firm';
                const isBroker = item.category === 'Forex Broker';

                return (
                  <div
                    key={`${item.server}-${item.broker}-${idx}`}
                    className="server-dropdown-item"
                    onClick={() => handleSelect(item)}
                    onMouseEnter={() => setHighlightedIndex(actualIndex)}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 'var(--radius-sm)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      background: isSelected
                        ? 'var(--accent-primary-subtle)'
                        : isHighlighted
                        ? 'var(--bg-hover)'
                        : 'transparent',
                      transition: 'background 0.1s ease',
                      marginBottom: '2px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: '26px',
                          height: '26px',
                          borderRadius: '6px',
                          background: isPropFirm ? 'var(--warning-subtle)' : isBroker ? 'var(--accent-primary-subtle)' : 'var(--bg-input)',
                          color: isPropFirm ? 'var(--warning)' : isBroker ? 'var(--accent-primary)' : 'var(--text-secondary)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}
                      >
                        {isPropFirm ? <Shield size={14} /> : isBroker ? <Globe size={14} /> : <Cpu size={14} />}
                      </div>

                      <div style={{ overflow: 'hidden' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span
                            className="mono"
                            style={{
                              fontSize: '13px',
                              fontWeight: 700,
                              color: isSelected ? 'var(--accent-primary)' : 'var(--text-primary)'
                            }}
                          >
                            {item.server}
                          </span>
                          <span
                            className={`badge ${item.type === 'live' ? 'badge-profit' : item.type === 'eval' ? 'badge-blue' : 'badge-neutral'}`}
                            style={{ fontSize: '9px', padding: '1px 5px', textTransform: 'uppercase' }}
                          >
                            {item.type}
                          </span>
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{item.broker}</span>
                          <span>•</span>
                          <span>{item.description || item.category}</span>
                        </div>
                      </div>
                    </div>

                    {isSelected && (
                      <div style={{ color: 'var(--accent-primary)', display: 'flex', alignItems: 'center' }}>
                        <Check size={16} />
                      </div>
                    )}
                  </div>
                );
              })
            ) : !searchTerm.trim() ? (
              <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '12px' }}>
                Loading MT5 server directory...
              </div>
            ) : (
              <div style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '12px' }}>
                No standard servers matching &quot;{searchTerm}&quot;. Click the option above to use as custom server.
              </div>
            )}
          </div>

          {/* Footer Info */}
          <div
            style={{
              padding: '6px 12px',
              borderTop: '1px solid var(--border-color)',
              background: 'var(--bg-card-alt)',
              fontSize: '11px',
              color: 'var(--text-muted)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <span>{filteredServers.length} servers available</span>
            <span>Server is <strong>Mandatory</strong> for connection</span>
          </div>
        </div>
      )}
    </div>
  );
};
