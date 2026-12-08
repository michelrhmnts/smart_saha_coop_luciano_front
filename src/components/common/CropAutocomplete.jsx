import { useState, useRef, useEffect, useMemo } from "react";
import { ChevronDown, Check, X, Search } from "lucide-react";
import { formatCropName } from "../../constants/crops";

const normalizeText = (str) =>
  (str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();

export default function CropAutocomplete({
  id,
  name,
  value = "",
  onChange,
  options = [],
  placeholder = "Rechercher ou sélectionner une culture...",
  required = false,
  disabled = false,
  className = "",
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  // Libellé mis en forme correspondant à la valeur actuelle
  const displayLabel = useMemo(() => {
    return value ? formatCropName(value) : "";
  }, [value]);

  // Synchroniser le terme de recherche avec la valeur sélectionnée quand le menu est fermé
  useEffect(() => {
    if (!isOpen) {
      setSearchTerm(displayLabel);
    }
  }, [isOpen, displayLabel]);

  // Filtrage insensible aux accents et à la casse
  const filteredOptions = useMemo(() => {
    if (!isOpen && displayLabel === searchTerm) {
      return options;
    }
    const query = normalizeText(searchTerm);
    if (!query) return options;
    return options.filter((crop) => normalizeText(crop).includes(query));
  }, [options, searchTerm, isOpen, displayLabel]);

  // Réinitialiser l'index surligné quand la liste filtrée change
  useEffect(() => {
    setHighlightedIndex(0);
  }, [filteredOptions.length]);

  // Fermer quand l'utilisateur clique en dehors
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
        setSearchTerm(displayLabel);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [displayLabel]);

  // Assurer que l'élément navigué au clavier soit visible
  useEffect(() => {
    if (isOpen && listRef.current) {
      const activeElement = listRef.current.children[highlightedIndex];
      if (activeElement) {
        activeElement.scrollIntoView({ block: "nearest" });
      }
    }
  }, [highlightedIndex, isOpen]);

  const handleSelect = (crop) => {
    onChange({ target: { name, value: crop } });
    setSearchTerm(formatCropName(crop));
    setIsOpen(false);
    if (inputRef.current) {
      inputRef.current.blur();
    }
  };

  const handleClear = (e) => {
    e.stopPropagation();
    onChange({ target: { name, value: "" } });
    setSearchTerm("");
    setIsOpen(false);
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (disabled) return;

    if (!isOpen) {
      if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setIsOpen(true);
        setSearchTerm("");
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev < filteredOptions.length - 1 ? prev + 1 : 0
        );
        break;
      case "ArrowUp":
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev > 0 ? prev - 1 : filteredOptions.length - 1
        );
        break;
      case "Enter":
        e.preventDefault();
        if (filteredOptions[highlightedIndex]) {
          handleSelect(filteredOptions[highlightedIndex]);
        }
        break;
      case "Escape":
        e.preventDefault();
        setIsOpen(false);
        setSearchTerm(displayLabel);
        break;
      case "Tab":
        setIsOpen(false);
        setSearchTerm(displayLabel);
        break;
      default:
        break;
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Champ masqué pour supporter la validation native HTML required */}
      <input
        type="text"
        name={name}
        id={id}
        value={value}
        onChange={() => {}}
        required={required}
        tabIndex={-1}
        className="sr-only"
        aria-hidden="true"
      />

      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400 dark:text-slate-500">
          <Search className="w-4 h-4" />
        </div>

        <input
          ref={inputRef}
          type="text"
          autoComplete="off"
          value={isOpen ? searchTerm : displayLabel}
          placeholder={placeholder}
          disabled={disabled}
          onFocus={() => {
            setIsOpen(true);
            setSearchTerm("");
          }}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 pl-9 pr-14 py-2.5 text-sm text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 outline-none transition focus:border-green-600 dark:focus:border-emerald-500 focus:ring-2 focus:ring-green-100 dark:focus:ring-emerald-900/30 disabled:opacity-50 disabled:cursor-not-allowed"
        />

        <div className="absolute inset-y-0 right-0 pr-2 flex items-center gap-1">
          {value && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              title="Effacer la sélection"
              className="p-1 text-gray-400 hover:text-gray-600 dark:text-slate-500 dark:hover:text-slate-300 rounded hover:bg-gray-100 dark:hover:bg-slate-700 transition"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            onClick={() => {
              if (isOpen) {
                setIsOpen(false);
                setSearchTerm(displayLabel);
              } else {
                setIsOpen(true);
                setSearchTerm("");
                inputRef.current?.focus();
              }
            }}
            className="p-1 text-gray-400 hover:text-gray-600 dark:text-slate-500 dark:hover:text-slate-300 rounded hover:bg-gray-100 dark:hover:bg-slate-700 transition"
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                isOpen ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {/* Menu déroulant flottant des suggestions */}
      {isOpen && !disabled && (
        <div className="absolute z-50 left-0 right-0 mt-1 max-h-60 overflow-y-auto rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 py-1 shadow-lg focus:outline-none text-sm animate-in fade-in zoom-in-95 duration-100">
          <ul ref={listRef} role="listbox">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((crop, index) => {
                const isSelected =
                  value && crop.toLowerCase() === value.toLowerCase();
                const isHighlighted = index === highlightedIndex;

                return (
                  <li
                    key={crop}
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    onClick={() => handleSelect(crop)}
                    className={`flex items-center justify-between px-3.5 py-2 cursor-pointer select-none transition-colors ${
                      isHighlighted
                        ? "bg-green-50 dark:bg-emerald-950/40 text-green-900 dark:text-emerald-200"
                        : "text-gray-700 dark:text-slate-200"
                    } ${isSelected ? "font-semibold text-green-700 dark:text-emerald-400" : ""}`}
                  >
                    <span>{formatCropName(crop)}</span>
                    {isSelected && (
                      <Check className="w-4 h-4 text-green-600 dark:text-emerald-400 shrink-0" />
                    )}
                  </li>
                );
              })
            ) : (
              <li className="px-3.5 py-3 text-center text-xs text-gray-500 dark:text-slate-400 select-none">
                Aucune culture ne correspond à « {searchTerm} »
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

