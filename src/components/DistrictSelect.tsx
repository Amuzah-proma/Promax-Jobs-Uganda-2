import { UGANDA_DISTRICT_GROUPS } from '../data/ugandaDistricts';

interface DistrictSelectProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  includeAllOption?: boolean;
  allOptionLabel?: string;
  className?: string;
  required?: boolean;
  ariaLabel?: string;
}

/**
 * Accessible native district selector containing all 135 official districts
 * of Uganda grouped by region (plus Entebbe, Fort Portal, and Remote).
 * Uses native <optgroup> for fast scrolling and keyboard/Android compatibility.
 */
export function DistrictSelect({
  id,
  value,
  onChange,
  includeAllOption = false,
  allOptionLabel = 'All Districts',
  className = 'w-full h-11 px-3 rounded-md border border-slate-300 bg-white text-sm text-slate-900 focus:border-[#1565d8] focus:ring-2 focus:ring-blue-100',
  required = false,
  ariaLabel,
}: DistrictSelectProps) {
  return (
    <select
      id={id}
      aria-label={ariaLabel}
      required={required}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={className}
    >
      {includeAllOption && <option value="">{allOptionLabel}</option>}
      {UGANDA_DISTRICT_GROUPS.map((group) => (
        <optgroup key={group.region} label={group.region}>
          {group.districts.map((district) => (
            <option key={district} value={district}>
              {district}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
