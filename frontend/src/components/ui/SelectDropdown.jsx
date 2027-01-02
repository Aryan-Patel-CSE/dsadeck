import React, { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export const SelectDropdown = ({
  value,
  onChange,
  options,
  ariaLabel,
  className = '',
  align = 'left',
  compact = false,
}) => {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const listboxId = useId();

  const selectedIndex = Math.max(
    0,
    options.findIndex((opt) => opt.value === value)
  );
  const selectedOption = options[selectedIndex] || options[0];

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open]);

  const openMenu = (initialIndex = selectedIndex) => {
    setActiveIndex(initialIndex);
    setOpen(true);
  };

  const closeMenu = (restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus) {
      triggerRef.current?.focus();
    }
  };

  const selectOption = (opt) => {
    if (opt.value !== value) {
      onChange(opt.value);
    }
    closeMenu(true);
  };

  const handleKeyDown = (e) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openMenu(selectedIndex);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % options.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActiveIndex((prev) => (prev - 1 + options.length) % options.length);
        break;
      case 'Home':
        e.preventDefault();
        setActiveIndex(0);
        break;
      case 'End':
        e.preventDefault();
        setActiveIndex(options.length - 1);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (options[activeIndex]) {
          selectOption(options[activeIndex]);
        }
        break;
      case 'Escape':
        e.preventDefault();
        closeMenu(true);
        break;
      case 'Tab':
        closeMenu(false);
        break;
      default:
        break;
    }
  };

  return (
    <div
      ref={rootRef}
      className={`custom-select ${compact ? 'custom-select-compact' : ''} ${className}`.trim()}
      data-open={open ? 'true' : 'false'}
    >
      <button
        ref={triggerRef}
        type="button"
        className="custom-select-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-label={ariaLabel}
        onClick={() => (open ? closeMenu(false) : openMenu(selectedIndex))}
        onKeyDown={handleKeyDown}
      >
        <span className="custom-select-value">
          {selectedOption?.dot && (
            <span
              className="custom-select-dot"
              style={{ backgroundColor: selectedOption.dot }}
              aria-hidden="true"
            />
          )}
          <span className="custom-select-label">{selectedOption?.label}</span>
        </span>
        <ChevronDown
          size={14}
          strokeWidth={2}
          className="custom-select-chevron"
          aria-hidden="true"
        />
      </button>

      <ul
        id={listboxId}
        role="listbox"
        aria-label={ariaLabel}
        className={`custom-select-menu ${align === 'right' ? 'align-right' : ''}`}
        tabIndex={-1}
      >
        {options.map((opt, idx) => {
          const isSelected = opt.value === value;
          const isActive = idx === activeIndex;
          return (
            <li
              key={opt.value}
              role="option"
              aria-selected={isSelected}
              className={`custom-select-option ${isSelected ? 'is-selected' : ''} ${
                isActive ? 'is-active' : ''
              }`}
              onMouseEnter={() => setActiveIndex(idx)}
              onMouseDown={(e) => {
                e.preventDefault();
                selectOption(opt);
              }}
            >
              <span className="custom-select-option-main">
                {opt.dot && (
                  <span
                    className="custom-select-dot"
                    style={{ backgroundColor: opt.dot }}
                    aria-hidden="true"
                  />
                )}
                <span>{opt.label}</span>
              </span>
              {isSelected && (
                <Check
                  size={14}
                  strokeWidth={2.2}
                  className="custom-select-check"
                  aria-hidden="true"
                />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};
