import React from 'react';
import { StyleProp, StyleSheet, Text, TextStyle, View } from 'react-native';

type MathNode =
  | { type: 'text'; value: string; isMath: boolean }
  | { type: 'frac'; num: string; den: string; isMath: boolean }
  | { type: 'sqrt'; inner: string; isMath: boolean }
  | { type: 'sup'; base: string; exp: string; isMath: boolean }
  | { type: 'sub'; base: string; sub: string; isMath: boolean };

const SYMBOL_MAP: [RegExp, string][] = [
  [/\\theta/g, 'θ'],
  [/\\alpha/g, 'α'],
  [/\\beta/g, 'β'],
  [/\\gamma/g, 'γ'],
  [/\\pi/g, 'π'],
  [/\\Delta/g, 'Δ'],
  [/\\angle/g, '∠'],
  [/\\times/g, '×'],
  [/\\div/g, '÷'],
  [/\\equiv/g, '≡'],
  [/\\pm/g, '±'],
  [/\\ge/g, '≥'],
  [/\\le/g, '≤'],
  [/\\neq/g, '≠'],
  [/\\rightarrow|\\to/g, '→'],
  [/\\circ/g, '°'],
  [/\\cdot/g, '·'],
  [/\\quad/g, '  '],
  [/\\,/g, ' '],
  [/\\%/g, '%'],
];

function replaceSymbols(input: string): string {
  let out = input;
  for (const [pattern, replacement] of SYMBOL_MAP) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

function readBalancedGroup(src: string, startIndex: number): [string, number] {
  if (src[startIndex] !== '{') {
    return [src[startIndex] ?? '', startIndex + 1];
  }
  let depth = 0;
  let i = startIndex;
  while (i < src.length) {
    if (src[i] === '{') depth += 1;
    else if (src[i] === '}') {
      depth -= 1;
      if (depth === 0) {
        return [src.slice(startIndex + 1, i), i + 1];
      }
    }
    i += 1;
  }
  return [src.slice(startIndex + 1), src.length];
}

function parseMathSegment(rawSegment: string, isMath: boolean): MathNode[] {
  const src = replaceSymbols(rawSegment);
  const nodes: MathNode[] = [];
  let textBuffer = '';
  let i = 0;

  const flushText = () => {
    if (textBuffer.length > 0) {
      nodes.push({ type: 'text', value: textBuffer, isMath });
      textBuffer = '';
    }
  };

  while (i < src.length) {
    if (src.startsWith('\\frac', i)) {
      let cursor = i + 5;
      while (src[cursor] === ' ') cursor += 1;
      if (src[cursor] === '{') {
        flushText();
        const [num, afterNum] = readBalancedGroup(src, cursor);
        let denStart = afterNum;
        while (src[denStart] === ' ') denStart += 1;
        const [den, afterDen] = readBalancedGroup(src, denStart);
        nodes.push({ type: 'frac', num, den, isMath: true });
        i = afterDen;
        continue;
      }
    }

    if (src.startsWith('\\sqrt', i)) {
      let cursor = i + 5;
      while (src[cursor] === ' ') cursor += 1;
      if (src[cursor] === '{') {
        flushText();
        const [inner, afterInner] = readBalancedGroup(src, cursor);
        nodes.push({ type: 'sqrt', inner, isMath: true });
        i = afterInner;
        continue;
      }
    }

    if ((src[i] === '^' || src[i] === '_') && i + 1 < src.length) {
      const isSup = src[i] === '^';
      const [group, nextIdx] =
        src[i + 1] === '{'
          ? readBalancedGroup(src, i + 1)
          : [src[i + 1], i + 2];

      let base = '';
      if (textBuffer.length > 0) {
        const match = textBuffer.match(/([A-Za-z0-9θπ)\]]+)$/);
        if (match) {
          base = match[1];
          textBuffer = textBuffer.slice(0, -base.length);
        }
      }
      flushText();
      nodes.push(
        isSup
          ? { type: 'sup', base, exp: group, isMath: true }
          : { type: 'sub', base, sub: group, isMath: true }
      );
      i = nextIdx;
      continue;
    }

    textBuffer += src[i];
    i += 1;
  }

  flushText();
  return nodes;
}

function parseMathLine(rawLine: string, defaultMath: boolean): MathNode[] {
  // Support $...$ inline LaTeX blocks inside prose sentences
  const parts = rawLine.split('$');
  if (parts.length <= 1) {
    return parseMathSegment(rawLine, defaultMath);
  }

  const nodes: MathNode[] = [];
  parts.forEach((part, idx) => {
    if (!part) return;
    const isMathSegment = defaultMath || idx % 2 === 1;
    nodes.push(...parseMathSegment(part, isMathSegment));
  });
  return nodes;
}

interface MathTextProps {
  text: string;
  color: string;
  fontSize?: number;
  lineHeight?: number;
  mathMode?: boolean;
  handwritten?: boolean;
  bold?: boolean;
  style?: StyleProp<TextStyle>;
  center?: boolean;
}

const MATH_CACHE = new Map<string, MathNode[]>();
const MATH_CACHE_LIMIT = 240;

function parseMathLineCached(raw: string, isMath: boolean): MathNode[] {
  const key = `${isMath ? 'M' : 'T'}:${raw}`;
  const cached = MATH_CACHE.get(key);
  if (cached) return cached;
  const parsed = parseMathLine(raw, isMath);
  if (MATH_CACHE.size >= MATH_CACHE_LIMIT) {
    const firstKey = MATH_CACHE.keys().next().value;
    if (firstKey !== undefined) MATH_CACHE.delete(firstKey);
  }
  MATH_CACHE.set(key, parsed);
  return parsed;
}

const PLAIN_INLINE_RE = /^[A-Za-z0-9\s,.:;%°₹$'()\-−]+$/;

function isPlainInlineMathToken(value: string): boolean {
  return PLAIN_INLINE_RE.test(value);
}

/**
 * Pure React Native LaTeX-style mathematical renderer using STIX Two Text (or
 * Kalam notebook style for step scratchpads), recursive nested fractions/exponents,
 * square-root overbars, and clean Plus Jakarta Sans UI prose.
 */
export const MathText = React.memo(function MathText({
  text,
  color,
  fontSize = 18,
  lineHeight,
  mathMode = false,
  handwritten = false,
  bold = false,
  style,
  center = false,
}: MathTextProps) {
  const proseFont = handwritten
    ? bold
      ? 'Kalam_700Bold'
      : 'Kalam_400Regular'
    : bold
      ? 'PlusJakartaSans_700Bold'
      : 'PlusJakartaSans_600SemiBold';
  const mathFont = handwritten
    ? bold
      ? 'Kalam_700Bold'
      : 'Kalam_400Regular'
    : bold
      ? 'STIXTwoText_700Bold'
      : 'STIXTwoText_600SemiBold';

  const lines = text.split('\n');

  const renderNodes = (
    rawExpression: string,
    keyPrefix: string,
    nodeFontSize: number,
    forceMath: boolean
  ): React.ReactNode => {
    const nodes = parseMathLineCached(rawExpression, forceMath);
    const nodeLineHeight =
      nodeFontSize === fontSize && lineHeight
        ? lineHeight
        : Math.round(nodeFontSize * 1.38);

    const getStyle = (isMath: boolean, plainInline = false): TextStyle => {
      const useProse = !isMath || (!forceMath && plainInline);
      return {
        color,
        fontFamily: useProse ? proseFont : mathFont,
        fontSize: useProse
          ? nodeFontSize
          : forceMath
            ? Math.round(nodeFontSize * 1.04)
            : nodeFontSize,
        lineHeight: nodeLineHeight,
        textAlignVertical: 'center',
        includeFontPadding: false,
      };
    };

    return nodes.map((node, idx) => {
      const key = `${keyPrefix}-${idx}`;

      if (node.type === 'text') {
        const plainInline = isPlainInlineMathToken(node.value);
        const textStyle = getStyle(node.isMath, plainInline);
        // Avoid splitting short math/simple text into excessive Text views
        if (nodes.length === 1 || node.value.length <= 16) {
          return (
            <Text key={key} style={[textStyle, style]}>
              {node.value}
            </Text>
          );
        }
        const tokens = node.value.split(/(\s+)/);
        return tokens.map((tok, tIdx) => {
          if (!tok) return null;
          return (
            <Text key={`${key}-t${tIdx}`} style={[textStyle, style]}>
              {tok}
            </Text>
          );
        });
      }

      if (node.type === 'frac') {
        const fracSize = Math.max(12, Math.round(nodeFontSize * 0.74));
        return (
          <View key={key} style={styles.fracBox}>
            <View style={styles.fracPartRow}>
              {renderNodes(node.num, `${key}-num`, fracSize, true)}
            </View>
            <View style={[styles.fracBar, { backgroundColor: color }]} />
            <View style={styles.fracPartRow}>
              {renderNodes(node.den, `${key}-den`, fracSize, true)}
            </View>
          </View>
        );
      }

      if (node.type === 'sqrt') {
        const innerSize = Math.max(12, Math.round(nodeFontSize * 0.92));
        const symbolStyle = getStyle(true);
        return (
          <View key={key} style={styles.sqrtBox}>
            <Text style={[symbolStyle, styles.sqrtSymbol, style]}>√</Text>
            <View style={[styles.sqrtRoof, { borderTopColor: color }]}>
              <View style={styles.inlineFlex}>
                {renderNodes(node.inner, `${key}-sqrt`, innerSize, true)}
              </View>
            </View>
          </View>
        );
      }

      if (node.type === 'sup') {
        const supSize = Math.max(9.5, Math.round(nodeFontSize * 0.66));
        const baseStyle = getStyle(true);
        return (
          <View key={key} style={styles.scriptRow}>
            {node.base ? (
              <Text style={[baseStyle, style]}>{node.base}</Text>
            ) : null}
            <View
              style={[
                styles.inlineFlex,
                { marginBottom: Math.round(nodeFontSize * 0.42) },
              ]}
            >
              {renderNodes(node.exp, `${key}-sup`, supSize, true)}
            </View>
          </View>
        );
      }

      const subSize = Math.max(9.5, Math.round(nodeFontSize * 0.66));
      const baseStyle = getStyle(true);
      return (
        <View key={key} style={styles.scriptRow}>
          {node.base ? (
            <Text style={[baseStyle, style]}>{node.base}</Text>
          ) : null}
          <View
            style={[
              styles.inlineFlex,
              { marginTop: Math.round(nodeFontSize * 0.36) },
            ]}
          >
            {renderNodes(node.sub, `${key}-sub`, subSize, true)}
          </View>
        </View>
      );
    });
  };

  return (
    <View style={styles.container}>
      {lines.map((line, lIdx) => (
        <View
          key={`line-${lIdx}`}
          style={[styles.lineRow, center && styles.lineCenter]}
        >
          {renderNodes(line, `l${lIdx}`, fontSize, mathMode)}
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    gap: 4,
  },
  lineRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  lineCenter: {
    justifyContent: 'center',
  },
  inlineFlex: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'nowrap',
  },
  fracBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    marginHorizontal: 2,
  },
  fracPartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  fracBar: {
    height: 1.4,
    width: '100%',
    minWidth: 16,
    marginVertical: 2,
    borderRadius: 1,
    opacity: 0.85,
  },
  sqrtBox: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginHorizontal: 1,
    paddingTop: 2,
  },
  sqrtSymbol: {
    marginRight: -1,
    includeFontPadding: false,
  },
  sqrtRoof: {
    borderTopWidth: 1.4,
    paddingLeft: 3,
    paddingRight: 4,
    paddingTop: 1,
  },
  scriptRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
