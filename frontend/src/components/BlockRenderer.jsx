import React from 'react';
import HeroBannerBlock from './blocks/HeroBannerBlock';
import StatsBarBlock from './blocks/StatsBarBlock';
import FeatureGridBlock from './blocks/FeatureGridBlock';
import TwoColumnsBlock from './blocks/TwoColumnsBlock';
import AccordionFaqBlock from './blocks/AccordionFaqBlock';
import PersonCardsBlock from './blocks/PersonCardsBlock';
import RichTextBlock from './blocks/RichTextBlock';
import ImageGalleryBlock from './blocks/ImageGalleryBlock';
import SchoolBasicInfoBlock from './blocks/SchoolBasicInfoBlock';
import SchoolIdentityHeaderBlock from './blocks/SchoolIdentityHeaderBlock';
import SchoolEmblemsBlock from './blocks/SchoolEmblemsBlock';
import SchoolIdentityTableBlock from './blocks/SchoolIdentityTableBlock';
import SchoolServiceAreaBlock from './blocks/SchoolServiceAreaBlock';
import SchoolHistoryBlock from './blocks/SchoolHistoryBlock';
import SchoolHistoryStoryBlock from './blocks/SchoolHistoryStoryBlock';
import SchoolVisionMissionBlock from './blocks/SchoolVisionMissionBlock';
import SchoolPersonnelBlock from './blocks/SchoolPersonnelBlock';
import SchoolMapBlock from './blocks/SchoolMapBlock';
import EServicesGridBlock from './blocks/EServicesGridBlock';
import DocumentListBlock from './blocks/DocumentListBlock';
import CalloutBannerBlock from './blocks/CalloutBannerBlock';
import QuickLinksGridBlock from './blocks/QuickLinksGridBlock';
import NewsFeedBlock from './blocks/NewsFeedBlock';
import DataTableBlock from './blocks/DataTableBlock';
import VideoEmbedBlock from './blocks/VideoEmbedBlock';
import TimelineBlock from './blocks/TimelineBlock';
import TabsSectionBlock from './blocks/TabsSectionBlock';
import ContactCardBlock from './blocks/ContactCardBlock';
import SpacerDividerBlock from './blocks/SpacerDividerBlock';
import ColumnsBlock from './blocks/ColumnsBlock';
import AnnouncementTickerBlock from './blocks/AnnouncementTickerBlock';
import DirectorMessageBlock from './blocks/DirectorMessageBlock';
import PrideShowcaseBlock from './blocks/PrideShowcaseBlock';
import ContactInfoBarBlock from './blocks/ContactInfoBarBlock';
import AdaptiveContainer from './adaptive/AdaptiveContainer';

export const BLOCK_COMPONENTS = {
  hero_banner: HeroBannerBlock,
  stats_bar: StatsBarBlock,
  feature_grid: FeatureGridBlock,
  two_columns: TwoColumnsBlock,
  accordion_faq: AccordionFaqBlock,
  person_cards: PersonCardsBlock,
  rich_text: RichTextBlock,
  image_gallery: ImageGalleryBlock,
  document_list: DocumentListBlock,
  callout_banner: CalloutBannerBlock,
  quick_links_grid: QuickLinksGridBlock,
  news_feed: NewsFeedBlock,
  data_table: DataTableBlock,
  video_embed: VideoEmbedBlock,
  timeline: TimelineBlock,
  tabs_section: TabsSectionBlock,
  contact_card: ContactCardBlock,
  spacer_divider: SpacerDividerBlock,
  columns: ColumnsBlock,
  school_basic_info: SchoolBasicInfoBlock,
  school_identity_header: SchoolIdentityHeaderBlock,
  school_emblems: SchoolEmblemsBlock,
  school_identity_table: SchoolIdentityTableBlock,
  school_service_area: SchoolServiceAreaBlock,
  school_history: SchoolHistoryBlock,
  school_history_story: SchoolHistoryStoryBlock,
  school_vision_mission: SchoolVisionMissionBlock,
  school_personnel: SchoolPersonnelBlock,
  school_map: SchoolMapBlock,
  e_services_grid: EServicesGridBlock,
  announcement_ticker: AnnouncementTickerBlock,
  director_message: DirectorMessageBlock,
  pride_showcase: PrideShowcaseBlock,
  contact_info_bar: ContactInfoBarBlock,
};

const BG_CLASSES = {
  none: '',
  white: 'bg-white rounded-[var(--tpl-radius-card)] border border-slate-200/70 shadow-(--tpl-card-shadow)',
  soft: 'bg-slate-50 rounded-[var(--tpl-radius-card)] border border-slate-200/60',
  emerald: 'bg-emerald-50/70 rounded-[var(--tpl-radius-card)] border border-emerald-200/60',
  dark: 'bg-slate-900 text-white rounded-[var(--tpl-radius-card)]',
  gradient: 'bg-linear-to-br from-emerald-50 via-white to-teal-50 rounded-[var(--tpl-radius-card)] border border-emerald-100',
};

const FULL_BLEED_BG_CLASSES = {
  none: '',
  white: 'bg-white border-y border-slate-200/70',
  soft: 'bg-slate-50 border-y border-slate-200/60',
  emerald: 'bg-emerald-50/70 border-y border-emerald-200/60',
  dark: 'bg-slate-900 text-white',
  gradient: 'bg-linear-to-br from-emerald-50 via-white to-teal-50 border-y border-emerald-100',
};

const PAD_CLASSES = {
  default: '',
  none: 'py-0',
  sm: 'py-3 sm:py-4',
  md: 'py-6 sm:py-8',
  lg: 'py-10 sm:py-14',
  xl: 'py-16 sm:py-20',
};

const WIDTH_CLASSES = {
  default: '',
  narrow: 'max-w-3xl mx-auto',
  normal: 'max-w-5xl mx-auto',
  wide: 'max-w-7xl mx-auto',
  full: 'w-full',
};

export function getBlockWrapperProps(style, { fullBleed = false } = {}) {
  if (!style || typeof style !== 'object') return null;
  const isEdgeToEdge = fullBleed && (!style.width || style.width === 'default' || style.width === 'full');
  const bgMap = isEdgeToEdge ? FULL_BLEED_BG_CLASSES : BG_CLASSES;
  const bgCls = bgMap[style.bg] || '';
  const padCls = PAD_CLASSES[style.padding] || '';
  const widthCls = WIDTH_CLASSES[style.width] || '';
  const visCls = [
    style.hideOnMobile ? 'hidden md:block' : '',
    style.hideOnDesktop ? 'md:hidden' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const id = typeof style.anchorId === 'string'
    ? style.anchorId.trim().replace(/[^a-zA-Z0-9_-]/g, '')
    : '';
  const hasStyle = Boolean(bgCls || padCls || widthCls || visCls || id);
  if (!hasStyle) return null;
  const pxCls = bgCls && !isEdgeToEdge ? 'px-2 sm:px-4' : '';
  return {
    id: id || undefined,
    className: [widthCls, bgCls, padCls, pxCls, visCls, 'scroll-mt-24']
      .filter(Boolean)
      .join(' '),
  };
}

export default function BlockRenderer({
  blocks,
  pageId,
  onPageUpdated,
  siteSettings,
  editorContext = null,
  fullBleed = false,
}) {
  if (!blocks) return null;

  let parsedBlocks = blocks;
  if (typeof blocks === 'string') {
    try {
      parsedBlocks = JSON.parse(blocks);
    } catch (e) {
      console.error('Failed to parse layout_data blocks JSON:', e);
      return null;
    }
  }

  if (!Array.isArray(parsedBlocks) || parsedBlocks.length === 0) {
    return null;
  }

  const isEditable = Boolean(editorContext?.editable);

  return (
    <AdaptiveContainer className={fullBleed ? 'w-full space-y-0' : 'w-full space-y-6'}>
      {parsedBlocks.map((block, index) => {
        if (!isEditable && block?.hidden) {
          return null;
        }
        const Component = BLOCK_COMPONENTS[block.type];
        if (!Component) {
          console.warn(`Unknown block type: ${block.type}`);
          return null;
        }

        const renderNestedBlocks = (nestedBlocks, depth = 1, nestedOpts = null) => {
          if (depth > 3 || !Array.isArray(nestedBlocks)) return null;
          return nestedBlocks.map((child, childIdx) => {
            if (!isEditable && child?.hidden) return null;
            const ChildComp = BLOCK_COMPONENTS[child?.type];
            if (!ChildComp) return null;
            const childWrapper = getBlockWrapperProps(child?.style);
            const childOnPatch =
              isEditable && nestedOpts?.onPatchChild
                ? (patch) => nestedOpts.onPatchChild(childIdx, patch)
                : undefined;
            const childEl = (
              <ChildComp
                key={childIdx}
                pageId={pageId}
                siteSettings={siteSettings}
                onUpdateSuccess={onPageUpdated}
                editable={isEditable}
                onPatchProps={childOnPatch}
                editorContext={editorContext}
                renderNestedBlocks={(nb, nextOpts) =>
                  renderNestedBlocks(nb, depth + 1, nextOpts || nestedOpts)
                }
                {...(child.props || {})}
              />
            );
            if (!childWrapper) return childEl;
            return (
              <div key={childIdx} id={childWrapper.id} className={childWrapper.className}>
                {childEl}
              </div>
            );
          });
        };

        const blockOnPatch =
          isEditable && editorContext?.onPatchBlockProps
            ? (patch) => editorContext.onPatchBlockProps(index, patch)
            : undefined;

        const rendered = (
          <Component
            key={index}
            pageId={pageId}
            siteSettings={siteSettings}
            onUpdateSuccess={onPageUpdated}
            editable={isEditable}
            onPatchProps={blockOnPatch}
            editorContext={editorContext}
            fullBleed={fullBleed}
            renderNestedBlocks={(nb, nestedOpts) => renderNestedBlocks(nb, 1, nestedOpts)}
            {...(block.props || {})}
          />
        );

        const wrapper = getBlockWrapperProps(block.style, { fullBleed });
        if (!wrapper) return rendered;
        return (
          <div key={index} id={wrapper.id} className={wrapper.className}>
            {rendered}
          </div>
        );
      })}
    </AdaptiveContainer>
  );
}
