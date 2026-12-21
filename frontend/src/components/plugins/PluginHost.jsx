import PopupBannerPlugin from './PopupBannerPlugin';
import VisitorCounterPlugin from './VisitorCounterPlugin';
import FloatingChatPlugin from './FloatingChatPlugin';
import PartnerLinksPlugin from './PartnerLinksPlugin';
import CornerRibbonPlugin from './CornerRibbonPlugin';

export default function PluginHost({ extensions = [], slot = 'global', isHome = false, isAdmin = false }) {
  if (isAdmin || !Array.isArray(extensions) || extensions.length === 0) {
    return null;
  }

  const byId = new Map();
  extensions.forEach((ext) => {
    if (ext && ext.id) {
      byId.set(ext.id, ext);
    }
  });

  if (slot === 'global') {
    const popup = byId.get('widget-popup-banner');
    const ribbon = byId.get('widget-ribbon');
    const floatingChat = byId.get('widget-floating-chat');

    return (
      <>
        {popup && isHome && <PopupBannerPlugin config={popup.config} isHome={isHome} />}
        {ribbon && <CornerRibbonPlugin config={ribbon.config} />}
        {floatingChat && <FloatingChatPlugin config={floatingChat.config} />}
      </>
    );
  }

  if (slot === 'homepage') {
    const partners = byId.get('widget-partner-links');
    const visitor = byId.get('analytics-visitor-counter');
    const visitorPlacement = visitor?.config?.placement || 'footer';
    const showVisitorHome = visitor && (visitorPlacement === 'homepage_section' || visitorPlacement === 'both');

    return (
      <>
        {showVisitorHome && <VisitorCounterPlugin config={visitor.config} slot="homepage" />}
        {partners && <PartnerLinksPlugin config={partners.config} />}
      </>
    );
  }

  if (slot === 'footer') {
    const visitor = byId.get('analytics-visitor-counter');
    const visitorPlacement = visitor?.config?.placement || 'footer';
    const showVisitorFooter = visitor && (visitorPlacement === 'footer' || visitorPlacement === 'both' || !visitorPlacement);

    if (!showVisitorFooter) return null;
    return <VisitorCounterPlugin config={visitor.config} slot="footer" />;
  }

  return null;
}
