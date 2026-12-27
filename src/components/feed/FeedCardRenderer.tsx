import React from 'react';
import { ThemePalette } from '../../theme/colors';
import {
  FeedCard,
  FeedCardCompletion,
  PyqMcqCard,
} from '../../types/feedCards';
import { CompareCard } from './CompareCard';
import { FillBlankCard } from './FillBlankCard';
import { MatchPairsCard } from './MatchPairsCard';
import { OrderAscCard } from './OrderAscCard';
import { SpotMistakeCard } from './SpotMistakeCard';

export { buildFeedQueue } from '../../utils/feedQueue';

interface FeedCardRendererProps {
  card: FeedCard;
  theme: ThemePalette;
  isCompleted: boolean;
  onComplete: (result: FeedCardCompletion) => void;
  metaTrailing?: React.ReactNode;
  toolbarSlot?: React.ReactNode;
  interactionHeight?: number;
  pinHeaderTop?: boolean;
  renderMcq?: (card: PyqMcqCard) => React.ReactNode;
}

/**
 * Polymorphic dispatcher for vertical FEED cards. Routes interactive drill types
 * to their modular tap-based cards and delegates `PYQ_MCQ` cleanly via `renderMcq`.
 */
export const FeedCardRenderer = React.memo(function FeedCardRenderer({
  card,
  theme,
  isCompleted,
  onComplete,
  metaTrailing,
  toolbarSlot,
  interactionHeight,
  pinHeaderTop = false,
  renderMcq,
}: FeedCardRendererProps) {
  switch (card.type) {
    case 'MATCH_PAIRS':
      return (
        <MatchPairsCard
          card={card}
          theme={theme}
          isCompleted={isCompleted}
          onComplete={onComplete}
          metaTrailing={metaTrailing}
          toolbarSlot={toolbarSlot}
          interactionHeight={interactionHeight}
          pinHeaderTop={pinHeaderTop}
        />
      );
    case 'FILL_BLANK':
      return (
        <FillBlankCard
          card={card}
          theme={theme}
          isCompleted={isCompleted}
          onComplete={onComplete}
          metaTrailing={metaTrailing}
          toolbarSlot={toolbarSlot}
          interactionHeight={interactionHeight}
          pinHeaderTop={pinHeaderTop}
        />
      );
    case 'SPOT_MISTAKE':
      return (
        <SpotMistakeCard
          card={card}
          theme={theme}
          isCompleted={isCompleted}
          onComplete={onComplete}
          metaTrailing={metaTrailing}
          toolbarSlot={toolbarSlot}
          interactionHeight={interactionHeight}
          pinHeaderTop={pinHeaderTop}
        />
      );
    case 'COMPARE':
      return (
        <CompareCard
          card={card}
          theme={theme}
          isCompleted={isCompleted}
          onComplete={onComplete}
          metaTrailing={metaTrailing}
          toolbarSlot={toolbarSlot}
          interactionHeight={interactionHeight}
          pinHeaderTop={pinHeaderTop}
        />
      );
    case 'ORDER_ASC':
      return (
        <OrderAscCard
          card={card}
          theme={theme}
          isCompleted={isCompleted}
          onComplete={onComplete}
          metaTrailing={metaTrailing}
          toolbarSlot={toolbarSlot}
          interactionHeight={interactionHeight}
          pinHeaderTop={pinHeaderTop}
        />
      );
    case 'PYQ_MCQ':
      return <>{renderMcq ? renderMcq(card) : null}</>;
  }
});
