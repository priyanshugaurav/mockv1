import React from 'react';
import Svg, { Path, Circle, Polygon } from 'react-native-svg';

export interface IconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  filled?: boolean;
  cutoutColor?: string;
}

export function HomeIcon({
  size = 20,
  color = '#141416',
  strokeWidth = 1.9,
  filled = false,
  cutoutColor = '#FFFFFF',
}: IconProps) {
  if (filled) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
          d="M12 2.5L2.5 10.8H5V21H19V10.8H21.5L12 2.5Z"
          fill={color}
        />
        <Path
          d="M9.5 21V15.5L12 13L14.5 15.5V21H9.5Z"
          fill={cutoutColor}
        />
      </Svg>
    );
  }

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="square"
      strokeLinejoin="miter"
    >
      <Path d="M3 10.5L12 3L21 10.5" />
      <Path d="M5.5 9V20.5H18.5V9" />
      <Path d="M9.5 20.5V15.5L12 13L14.5 15.5V20.5" />
    </Svg>
  );
}

export function TopicsIcon({
  size = 20,
  color = '#141416',
  strokeWidth = 2,
  filled = false,
  cutoutColor = '#FFFFFF',
}: IconProps) {
  if (filled) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
          d="M6.5 2H20v16H6.5A2.5 2.5 0 0 0 4 20.5v-16A2.5 2.5 0 0 1 6.5 2z"
          fill={color}
        />
        <Path
          d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20v3a2 2 0 0 1-2 2H6.5A2.5 2.5 0 0 1 4 19.5z"
          stroke={color}
          strokeWidth={1.8}
          fill={cutoutColor}
        />
        <Path
          d="M8.5 7.5h7.5M8.5 11.5h5.5"
          stroke={cutoutColor}
          strokeWidth={2}
          strokeLinecap="round"
        />
      </Svg>
    );
  }

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <Path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      <Path d="M8 7h8" />
      <Path d="M8 11h6" />
    </Svg>
  );
}

export function RankIcon({
  size = 20,
  color = '#141416',
  strokeWidth = 2,
  filled = false,
}: IconProps) {
  if (filled) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
          d="M6 4h12v6a6 6 0 0 1-12 0V4z"
          fill={color}
        />
        <Path
          d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
        />
        <Path
          d="M12 15v4M7 22h10"
          stroke={color}
          strokeWidth={2.2}
          strokeLinecap="round"
        />
      </Svg>
    );
  }

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <Path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <Path d="M4 22h16" />
      <Path d="M10 14.66V17c0 .55-.45 1-1 1H8v4h8v-4h-1c-.55 0-1-.45-1-1v-2.34" />
      <Path d="M6 4h12v6a6 6 0 0 1-12 0V4z" />
    </Svg>
  );
}

export function UserIcon({
  size = 26,
  color = '#141416',
  strokeWidth = 1.9,
  filled = false,
  cutoutColor = '#FFFFFF',
}: IconProps) {
  if (filled) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        {/* Sharp chamfered head */}
        <Path
          d="M12 3L16 5.2V9.8L12 12L8 9.8V5.2L12 3Z"
          fill={color}
        />
        {/* Broad angular armored bust */}
        <Path
          d="M3.5 21L6 14.8L12 13L18 14.8L20.5 21H3.5Z"
          fill={color}
        />
        {/* Subtle collar notch cutout */}
        <Path
          d="M9.5 13.8L12 16.5L14.5 13.8"
          stroke={cutoutColor}
          strokeWidth={1.8}
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
      </Svg>
    );
  }

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="square"
      strokeLinejoin="miter"
    >
      <Path d="M12 3.2L15.8 5.4V9.6L12 11.8L8.2 9.6V5.4L12 3.2Z" />
      <Path d="M4 20.5L6.2 14.8L12 13.2L17.8 14.8L20 20.5H4Z" />
    </Svg>
  );
}

export function FlameIcon({
  size = 16,
  color = '#F97316',
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Path d="M12 2C12 2 7 7.2 7 12.5C7 15.8 9.2 18.5 12 19.5C14.8 18.5 17 15.8 17 12.5C17 10.5 16 8.5 14.5 7C14.5 7 14.5 9.5 13 10.5C13 7.5 12 2 12 2Z" />
      <Path
        d="M12 19.5C10.3 19.5 9 18.1 9 16.4C9 14.8 10.5 13.5 12 12C13.5 13.5 15 14.8 15 16.4C15 18.1 13.7 19.5 12 19.5Z"
        fill="#FBBF24"
      />
    </Svg>
  );
}

export function CheckIcon({
  size = 12,
  color = '#FFFFFF',
  strokeWidth = 2.6,
}: IconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M20 6L9 17l-5-5" />
    </Svg>
  );
}

export function PlayIcon({ size = 14, color = '#141416' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Polygon points="6 4 20 12 6 20 6 4" />
    </Svg>
  );
}

export function ChevronDownIcon({
  size = 14,
  color = '#141416',
  strokeWidth = 2.2,
}: IconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M6 9l6 6 6-6" />
    </Svg>
  );
}

export function ChevronRightIcon({
  size = 14,
  color = '#141416',
  strokeWidth = 2.1,
}: IconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M9 6l6 6-6 6" />
    </Svg>
  );
}

export function ZapIcon({ size = 14, color = '#F59E0B' }: IconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={color}
      stroke={color}
      strokeWidth={1}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </Svg>
  );
}

export function ChevronsUpIcon({
  size = 20,
  color = '#141416',
  strokeWidth = 2.2,
}: IconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M17 11l-5-5-5 5" />
      <Path d="M17 18l-5-5-5 5" />
    </Svg>
  );
}

export function ArrowUpIcon({
  size = 22,
  color = '#FFFFFF',
  strokeWidth = 2.8,
}: IconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M12 19V5" />
      <Path d="M5 12l7-7 7 7" />
    </Svg>
  );
}

export function CrownIcon({ size = 13, color = '#D97706' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Path d="M3 18h18v2H3v-2zm0-2l2-9 5 4 2-6 2 6 5-4 2 9H3z" />
    </Svg>
  );
}

export function SunIcon({
  size = 14,
  color = '#F59E0B',
  strokeWidth = 2,
}: IconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Circle cx="12" cy="12" r="4" />
      <Path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </Svg>
  );
}

export function MoonIcon({
  size = 14,
  color = '#FAFAFA',
  strokeWidth = 2,
}: IconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </Svg>
  );
}

export function FeedIcon({
  size = 20,
  color = '#141416',
  strokeWidth = 1.85,
  filled = false,
  cutoutColor = '#FFFFFF',
}: IconProps) {
  if (filled) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
          d="M8.5 3H15.5M6.5 5.8H17.5"
          stroke={color}
          strokeWidth={1.85}
          strokeLinecap="square"
        />
        <Path d="M4.5 8.5H19.5V21H4.5V8.5Z" fill={color} />
        <Path
          d="M8.5 13H15.5M8.5 16.5H13"
          stroke={cutoutColor}
          strokeWidth={1.85}
          strokeLinecap="square"
        />
      </Svg>
    );
  }

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="square"
      strokeLinejoin="miter"
    >
      <Path d="M8.5 3H15.5" />
      <Path d="M6.5 5.8H17.5" />
      <Path d="M4.5 8.5H19.5V20.5H4.5V8.5Z" />
      <Path d="M8.5 13H15.5" strokeWidth={1.55} />
      <Path d="M8.5 16.5H13" strokeWidth={1.55} />
    </Svg>
  );
}

export function MistakesIcon({
  size = 20,
  color = '#141416',
  strokeWidth = 1.85,
  filled = false,
  cutoutColor = '#FFFFFF',
}: IconProps) {
  if (filled) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
          d="M6 3H18V21L12 16.6L6 21V3Z"
          fill={color}
        />
        <Path
          d="M12 7.2V11.4"
          stroke={cutoutColor}
          strokeWidth={2}
          strokeLinecap="square"
        />
        <Circle cx="12" cy="14" r="1.05" fill={cutoutColor} />
      </Svg>
    );
  }

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="square"
      strokeLinejoin="miter"
    >
      <Path d="M6 3.5H18V20.5L12 16.4L6 20.5V3.5Z" />
      <Path d="M12 7.5V11.3" strokeWidth={1.75} />
      <Circle cx="12" cy="13.9" r="0.95" fill={color} stroke="none" />
    </Svg>
  );
}

export function ShieldIcon({
  size = 20,
  color = '#1E1B18',
  strokeWidth = 1.9,
  filled = false,
  cutoutColor = '#FAF8F4',
}: IconProps) {
  if (filled) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
          d="M12 2.2L4.2 4.8L4.8 12.6L12 21.8L19.2 12.6L19.8 4.8L12 2.2Z"
          fill={color}
        />
        <Path
          d="M8.6 8.2L15.4 15M15.4 8.2L8.6 15"
          stroke={cutoutColor}
          strokeWidth={1.9}
          strokeLinecap="square"
        />
        <Path
          d="M7.6 13.6L9.8 15.8M16.4 13.6L14.2 15.8"
          stroke={cutoutColor}
          strokeWidth={1.6}
          strokeLinecap="square"
        />
      </Svg>
    );
  }

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="square"
      strokeLinejoin="miter"
    >
      <Path d="M12 2.2L4.2 4.8L4.8 12.6L12 21.8L19.2 12.6L19.8 4.8L12 2.2Z" />
      <Path d="M8.8 8.3L15.2 14.7M15.2 8.3L8.8 14.7" strokeWidth={1.5} />
      <Path d="M7.8 13.3L9.8 15.3M16.2 13.3L14.2 15.3" strokeWidth={1.35} />
    </Svg>
  );
}

export function SearchIcon({
  size = 16,
  color = '#78716C',
  strokeWidth = 2,
}: IconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Circle cx="11" cy="11" r="7" />
      <Path d="M20 20l-3.5-3.5" />
    </Svg>
  );
}

export function ArrowLeftIcon({
  size = 18,
  color = '#1E1B18',
  strokeWidth = 2.2,
}: IconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M19 12H5" />
      <Path d="M12 19l-7-7 7-7" />
    </Svg>
  );
}

export function ArrowRightIcon({
  size = 16,
  color = '#FAF8F4',
  strokeWidth = 2.2,
}: IconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M5 12h14" />
      <Path d="M12 5l7 7-7 7" />
    </Svg>
  );
}

export function CloseIcon({
  size = 13,
  color = '#FFFFFF',
  strokeWidth = 2.4,
}: IconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M18 6L6 18" />
      <Path d="M6 6l12 12" />
    </Svg>
  );
}
