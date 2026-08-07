'use client';

import React, { useEffect, useRef, useState, useMemo, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, X, Search, Check } from 'lucide-react';

export interface SelectOption {
  value: number | string;
  label: string;
}

interface SearchableSelectProps {
  value: number | string | null;
  onChange: (value: number | string | null) => void;
  options: SelectOption[];
  placeholder?: string;
  isClearable?: boolean;
  isDisabled?: boolean;
  isLoading?: boolean;
  className?: string;
  noOptionsMessage?: string;
}

export default function SearchableSelect({
  value,
  onChange,
  options,
  placeholder = 'Pilih...',
  isClearable = false,
  isDisabled = false,
  isLoading = false,
  className = '',
  noOptionsMessage = 'Tidak ada hasil',
}: SearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightIndex, setHighlightIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const selectedOption = useMemo(
    () => options.find((o) => o.value === value) ?? null,
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    if (!query.trim()) return options;
    const q = query.toLowerCase();
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query]);

  // Close on outside click (checks both the trigger and the portaled menu)
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      const clickedTrigger = containerRef.current?.contains(target);
      const clickedMenu = listRef.current?.closest('[data-searchable-select-menu]')?.contains(target);
      if (!clickedTrigger && !clickedMenu) {
        setIsOpen(false);
        setQuery('');
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Compute menu position relative to the viewport (used for the portal) whenever it opens,
  // and keep it in sync on scroll/resize so it never drifts away from the trigger.
  useLayoutEffect(() => {
    if (!isOpen) {
      setMenuPos(null);
      return;
    }
    const updatePosition = () => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      setMenuPos({ top: rect.bottom + 4, left: rect.left, width: rect.width });
    };
    updatePosition();
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [isOpen]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
      setHighlightIndex(0);
    }
  }, [isOpen]);

  // Scroll highlighted item into view
  useEffect(() => {
    if (!isOpen || !listRef.current) return;
    const el = listRef.current.children[highlightIndex] as HTMLElement | undefined;
    el?.scrollIntoView({ block: 'nearest' });
  }, [highlightIndex, isOpen]);

  const openDropdown = () => {
    if (isDisabled) return;
    setIsOpen(true);
  };

  const selectOption = (opt: SelectOption) => {
    onChange(opt.value);
    setIsOpen(false);
    setQuery('');
  };

  const clearValue = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(null);
    setQuery('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === ' ') {
        e.preventDefault();
        openDropdown();
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightIndex((i) => Math.min(i + 1, filteredOptions.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightIndex((i) => Math.max(i - 1, 0));
        break;
      case 'Enter':
        e.preventDefault();
        if (filteredOptions[highlightIndex]) {
          selectOption(filteredOptions[highlightIndex]);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        setQuery('');
        break;
      case 'Tab':
        setIsOpen(false);
        setQuery('');
        break;
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div
        onClick={openDropdown}
        onKeyDown={handleKeyDown}
        tabIndex={isDisabled ? -1 : 0}
        className={`flex w-full items-center justify-between rounded-md border px-2.5 py-1.5 text-sm transition-colors ${
          isDisabled
            ? 'cursor-not-allowed border-gray-200 bg-gray-50 text-gray-400'
            : 'cursor-pointer border-gray-300 bg-white hover:border-gray-400'
        } ${isOpen ? 'border-blue-500 ring-1 ring-blue-500' : ''}`}
      >
        {isOpen ? (
          <div className="flex flex-1 items-center gap-1.5">
            <Search className="h-3.5 w-3.5 shrink-0 text-gray-400" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={selectedOption?.label ?? placeholder}
              className="w-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-gray-400"
            />
          </div>
        ) : (
          <span className={`truncate ${selectedOption ? 'text-gray-900' : 'text-gray-400'}`}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        )}

        <div className="flex shrink-0 items-center gap-1 pl-1.5">
          {isClearable && selectedOption && !isDisabled && (
            <button
              type="button"
              onClick={clearValue}
              className="rounded p-0.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              tabIndex={-1}
              title="Bersihkan"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <ChevronDown
            className={`h-3.5 w-3.5 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          />
        </div>
      </div>

      {isOpen &&
        mounted &&
        menuPos &&
        createPortal(
          <div
            data-searchable-select-menu
            style={{ position: 'fixed', top: menuPos.top, left: menuPos.left, width: menuPos.width }}
            className="z-50 overflow-hidden rounded-md border border-gray-200 bg-white shadow-lg"
          >
            {isLoading ? (
              <div className="px-3 py-2.5 text-center text-sm text-gray-400">Memuat...</div>
            ) : filteredOptions.length === 0 ? (
              <div className="px-3 py-2.5 text-center text-sm text-gray-400">{noOptionsMessage}</div>
            ) : (
              <ul ref={listRef} className="max-h-56 overflow-y-auto py-1">
                {filteredOptions.map((opt, index) => {
                  const isSelected = opt.value === value;
                  const isHighlighted = index === highlightIndex;
                  return (
                    <li
                      key={opt.value}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => selectOption(opt)}
                      onMouseEnter={() => setHighlightIndex(index)}
                      className={`flex cursor-pointer items-center justify-between px-3 py-1.5 text-sm ${
                        isHighlighted ? 'bg-blue-50' : ''
                      } ${isSelected ? 'font-medium text-blue-600' : 'text-gray-700'}`}
                    >
                      <span className="truncate">{opt.label}</span>
                      {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-blue-600" />}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}