import React, { useState, useEffect, useRef, useMemo } from 'react';
import PostContent from '../PostContent';
import {
  LayoutDashboard,
  FileText,
  Files,
  Image as ImageIcon,
  Sliders,
  Settings,
  LogOut,
  Plus,
  Search,
  Edit,
  Trash2,
  ExternalLink,
  Copy,
  Check,
  Upload,
  RefreshCw,
  Eye,
  Key,
  ShieldAlert,
  Save,
  X,
  AlertCircle,
  Sparkles,
  Bot,
  Layers,
  Globe,
  Loader2,
  Users,
  KeyRound,
  Shield,
  UserCheck,
  Power,
  Lock,
  Tag,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Home,
  Building2,
  Newspaper,
  Phone,
  GraduationCap,
  Puzzle,
  Palette,
  Database,
  Menu,
  User
} from 'lucide-react';
import AdminExtensions from './AdminExtensions';
import AdminSchoolDataTab from './AdminSchoolDataTab';
import AdminImagePickerField from './AdminImagePickerField';
import AdminBackupCard from './AdminBackupCard';
import AdminUpdateCard from './AdminUpdateCard';
import { THEME_PRESETS, applySchoolTheme } from '../../utils/theme';
import {
  fetchPosts,
  createPost,
  updatePost,
  deletePost,
  fetchCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  fetchPages,
  createPage,
  updatePage,
  deletePage,
  fetchMenu,
  fetchAdminStats,
  fetchMedia,
  uploadMedia,
  deleteMedia,
  fetchHomepageConfig,
  updateHomepageConfig,
  fetchSiteSettings,
  updateSiteSettings,
  adminChangePassword,
  fetchUsers,
  createUser,
  updateUser,
  deleteUser,
  fetchAgentKeys,
  createAgentKey,
  updateAgentKey,
  deleteAgentKey,
  toggleAgentKey,
  fetchGoogleDriveStatus,
  fetchGoogleDriveOAuthURL,
  checkSystemUpdate
} from '../../api';
import {
  Skeleton,
  AdminStatCardSkeleton,
  AdminTableSkeleton,
  MediaGridSkeleton
} from '../skeleton';
import VisualBlockEditor, {
  extractTextFromBlocks,
  convertMarkdownToUnifiedBlocks,
} from './VisualBlockEditor';
import Modal from './ui/Modal';
import { useConfirmDialog } from './ui/ConfirmDialog';
import OverviewTab from './tabs/OverviewTab';
import PostsTab from './tabs/PostsTab';
import PagesTab from './tabs/PagesTab';
import MediaTab from './tabs/MediaTab';
import UsersTab from './tabs/UsersTab';
import AgentKeysTab from './tabs/AgentKeysTab';
import CategoryModal from './modals/CategoryModal';
import PostEditorModal from './modals/PostEditorModal';
import PageEditorModal from './modals/PageEditorModal';

export default function AdminDashboard({
  onLogout,
  onViewSite,
  onSiteSettingsUpdated,
  token,
  initialMustChangePassword = false,
  activeTab: controlledActiveTab,
  activeSection: controlledActiveSection,
  onTabChange
}) {
  const { confirm, confirmDialog } = useConfirmDialog();
  const [internalActiveTab, setInternalActiveTab] = useState('overview'); // overview, posts, pages, media, customizer, settings
  const activeTab = controlledActiveTab || internalActiveTab;
  const setActiveTab = (tab, section = null) => {
    if (onTabChange) {
      onTabChange(tab, section);
    } else {
      setInternalActiveTab(tab);
    }
  };
  const [stats, setStats] = useState(null);
  const [dataVersion, setDataVersion] = useState(0);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('school_admin_user') || 'null');
    } catch {
      return null;
    }
  });

  // Force Change Password State (on first login)
  const [mustChangePassword, setMustChangePassword] = useState(initialMustChangePassword);
  const [forceOldPassword, setForceOldPassword] = useState('');
  const [forceNewPassword, setForceNewPassword] = useState('');
  const [forceConfirmPassword, setForceConfirmPassword] = useState('');
  const [forcePasswordLoading, setForcePasswordLoading] = useState(false);
  const [forcePasswordError, setForcePasswordError] = useState('');

  // Data States
  const [posts, setPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [editingCategoryName, setEditingCategoryName] = useState('');
  const [categoryLoading, setCategoryLoading] = useState(false);
  const [pages, setPages] = useState([]);
  const [mediaList, setMediaList] = useState([]);
  const [homepageConfig, setHomepageConfigState] = useState(null);
  const [siteSettings, setSiteSettingsState] = useState(null);
  const [schoolDataSection, setSchoolDataSection] = useState(
    controlledActiveTab === 'school_data' && controlledActiveSection ? controlledActiveSection : 'eservices'
  );
  const [settingsSection, setSettingsSection] = useState(
    controlledActiveTab === 'settings' && controlledActiveSection ? controlledActiveSection : 'identity'
  ); // identity | theme | seo | backup | update | account
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const profileMenuRef = useRef(null);

  useEffect(() => {
    if (activeTab === 'settings' && controlledActiveSection) {
      setSettingsSection(controlledActiveSection);
    }
    if (activeTab === 'school_data' && controlledActiveSection) {
      setSchoolDataSection(controlledActiveSection);
    }
  }, [activeTab, controlledActiveSection]);

  const isAdmin = !currentUser || !currentUser.role || currentUser.role === 'admin' || currentUser.role === 'administrator';

  const navigateTo = (tab, section = null) => {
    setActiveTab(tab, section);
    if (tab === 'settings' && section) {
      setSettingsSection(section);
    }
    if (tab === 'school_data' && section) {
      setSchoolDataSection(section);
    }
    setProfileMenuOpen(false);
    setMobileNavOpen(false);
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Posts Filters & Pagination
  const [postSearch, setPostSearch] = useState('');
  const [postCategoryFilter, setPostCategoryFilter] = useState('ทั้งหมด');
  const [postStatusFilter, setPostStatusFilter] = useState('all'); // all | published | draft
  const [postSortBy, setPostSortBy] = useState('newest'); // newest | oldest | views
  const [selectedPostIds, setSelectedPostIds] = useState([]);
  const [bulkPostLoading, setBulkPostLoading] = useState(false);
  const [showPostAdvanced, setShowPostAdvanced] = useState(false);
  const [showPageAdvanced, setShowPageAdvanced] = useState(false);
  const [adminPostPage, setAdminPostPage] = useState(1);
  const adminPostsPerPage = 10;

  // Modals
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState(null); // null = create new
  const [postContentTab, setPostContentTab] = useState('write'); // 'write' | 'preview'
  const [uploadingPostPdf, setUploadingPostPdf] = useState(false);
  const [uploadingPostImg, setUploadingPostImg] = useState(false);
  const pdfFileInputRef = useRef(null);
  const imgFileInputRef = useRef(null);
  const [postFormData, setPostFormData] = useState({
    title: '',
    slug: '',
    category: 'วิชาการ',
    summary: '',
    layout_type: 'standard',
    layout_data: '[]',
    content: '',
    image_url: '',
    status: 'published',
    author: ''
  });

  const [pageModalOpen, setPageModalOpen] = useState(false);
  const [editingPage, setEditingPage] = useState(null);
  const [navMenuParents, setNavMenuParents] = useState([
    { id: 'about', title: 'เกี่ยวกับโรงเรียน' },
    { id: 'eservice', title: 'ระบบ E-Service' },
    { id: 'news', title: 'ข่าวและประกาศ' },
    { id: 'home', title: 'หน้าแรก' },
    { id: 'contact', title: 'ติดต่อเรา' }
  ]);
  const [pageFormData, setPageFormData] = useState({
    title: '',
    slug: '',
    layout_type: 'blocks',
    layout_data: '[]',
    content: '',
    status: 'published',
    show_in_menu: false,
    show_in_bottom_nav: false,
    menu_title: '',
    menu_order: 0,
    menu_parent: '',
    menu_icon: ''
  });

  const postInitialSnapshotRef = useRef('');
  const pageInitialSnapshotRef = useRef('');

  const editorLinkTargets = useMemo(() => {
    const pageItems = (Array.isArray(pages) ? pages : [])
      .filter((pg) => pg && pg.slug)
      .map((pg) => ({
        label: pg.title || pg.slug,
        url: `/pages/${pg.slug}`,
        group: 'หน้าเพจ',
      }));
    const postItems = (Array.isArray(posts) ? posts : [])
      .filter((pt) => pt && pt.id)
      .slice(0, 40)
      .map((pt) => ({
        label: pt.title || `ข่าว #${pt.id}`,
        url: `/posts/${pt.id}`,
        group: 'ข่าวสาร',
      }));
    return [...pageItems, ...postItems];
  }, [pages, posts]);

  const isPostDirty =
    postModalOpen &&
    postInitialSnapshotRef.current !== '' &&
    JSON.stringify(postFormData) !== postInitialSnapshotRef.current;

  const isPageDirty =
    pageModalOpen &&
    pageInitialSnapshotRef.current !== '' &&
    JSON.stringify(pageFormData) !== pageInitialSnapshotRef.current;

  // Auto-save dirty drafts to localStorage
  useEffect(() => {
    if (!isPostDirty) return;
    const key = editingPost ? `school_cms_draft_post_${editingPost.id}` : 'school_cms_draft_post_new';
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(key, JSON.stringify(postFormData));
      } catch {
        // ignore storage quota errors
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [isPostDirty, postFormData, editingPost]);

  useEffect(() => {
    if (!isPageDirty) return;
    const key = editingPage ? `school_cms_draft_page_${editingPage.id}` : 'school_cms_draft_page_new';
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(key, JSON.stringify(pageFormData));
      } catch {
        // ignore storage quota errors
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [isPageDirty, pageFormData, editingPage]);

  // Warn before closing tab/refreshing when unsaved changes exist
  useEffect(() => {
    if (!isPostDirty && !isPageDirty) return;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isPostDirty, isPageDirty]);

  const closePostModalSafely = async () => {
    if (isPostDirty) {
      const ok = await confirm({
        title: 'ละทิ้งการแก้ไขที่ยังไม่บันทึก?',
        message: 'มีข้อมูลที่ยังไม่ได้บันทึก หากปิดหน้านี้ข้อมูลที่แก้ไขไว้จะหายไป',
        confirmLabel: 'ละทิ้งและปิด',
        cancelLabel: 'กลับไปแก้ไข',
        tone: 'danger',
      });
      if (!ok) return;
      try {
        localStorage.removeItem(editingPost ? `school_cms_draft_post_${editingPost.id}` : 'school_cms_draft_post_new');
      } catch {
        // ignore
      }
    }
    postInitialSnapshotRef.current = '';
    setPostModalOpen(false);
  };

  const closePageModalSafely = async () => {
    if (isPageDirty) {
      const ok = await confirm({
        title: 'ละทิ้งการแก้ไขที่ยังไม่บันทึก?',
        message: 'มีข้อมูลที่ยังไม่ได้บันทึก หากปิดหน้านี้ข้อมูลที่แก้ไขไว้จะหายไป',
        confirmLabel: 'ละทิ้งและปิด',
        cancelLabel: 'กลับไปแก้ไข',
        tone: 'danger',
      });
      if (!ok) return;
      try {
        localStorage.removeItem(editingPage ? `school_cms_draft_page_${editingPage.id}` : 'school_cms_draft_page_new');
      } catch {
        // ignore
      }
    }
    pageInitialSnapshotRef.current = '';
    setPageModalOpen(false);
  };

  // Users Management State
  const [users, setUsers] = useState([]);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userFormData, setUserFormData] = useState({
    username: '',
    name: '',
    role: 'admin',
    password: ''
  });
  const [submittingUser, setSubmittingUser] = useState(false);

  // AI Agent API Keys State
  const [agentKeys, setAgentKeys] = useState([]);
  const [keyModalOpen, setKeyModalOpen] = useState(false);
  const [editingKey, setEditingKey] = useState(null);
  const [keyFormData, setKeyFormData] = useState({
    name: '',
    description: '',
    author_name: ''
  });
  const [newlyCreatedKey, setNewlyCreatedKey] = useState(null);
  const [submittingKey, setSubmittingKey] = useState(false);

  // Password Change State
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);

  // Media Upload State
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadAlt, setUploadAlt] = useState('');
  const [uploading, setUploading] = useState(false);
  const [copiedMediaId, setCopiedMediaId] = useState(null);
  const [copiedKey, setCopiedKey] = useState(false);

  // Submitting States
  const [submittingPost, setSubmittingPost] = useState(false);
  const [submittingPage, setSubmittingPage] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingHomepage, setSavingHomepage] = useState(false);
  const [driveStatus, setDriveStatus] = useState(null);
  const [reconnectingDrive, setReconnectingDrive] = useState(false);
  const [updateInfo, setUpdateInfo] = useState(null);
  const [dismissUpdateBanner, setDismissUpdateBanner] = useState(false);

  const handleReconnectGoogleDrive = async () => {
    setReconnectingDrive(true);
    try {
      const targetExtId = driveStatus?.ext_id || 'storage-google-drive';
      const res = await fetchGoogleDriveOAuthURL('', targetExtId, token);
      if (!res?.auth_url) throw new Error('ไม่สามารถสร้าง URL เชื่อมต่อ Google Drive ได้');
      const popup = window.open(res.auth_url, 'GoogleDriveOAuth', 'width=560,height=700');
      const onMessage = async (event) => {
        if (event.data?.type === 'GOOGLE_DRIVE_OAUTH_SUCCESS') {
          window.removeEventListener('message', onMessage);
          setReconnectingDrive(false);
          const refreshed = await fetchGoogleDriveStatus(token).catch(() => null);
          if (refreshed) setDriveStatus(refreshed);
          showNotification('เชื่อมต่อ Google Drive ใหม่สำเร็จแล้ว!', 'success');
        }
      };
      window.addEventListener('message', onMessage);
      const timer = setInterval(async () => {
        if (popup && popup.closed) {
          clearInterval(timer);
          window.removeEventListener('message', onMessage);
          setReconnectingDrive(false);
          const refreshed = await fetchGoogleDriveStatus(token).catch(() => null);
          if (refreshed) setDriveStatus(refreshed);
        }
      }, 800);
    } catch (err) {
      setReconnectingDrive(false);
      showNotification(err.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อ Google Drive', 'error');
    }
  };

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  const loadAllData = async () => {
    setLoading(true);
    let sessionExpired = false;
    try {
      const [statsData, postsData, categoriesData, pagesData, menuData, mediaData, homeData, settingsData, usersData, keysData, gdriveStatusData] = await Promise.all([
        fetchAdminStats(token).catch(err => { if (err.status === 401) sessionExpired = true; return null; }),
        fetchPosts({ limit: 100 }).catch(() => []),
        fetchCategories().catch(() => []),
        fetchPages().catch(() => []),
        fetchMenu().catch(() => []),
        fetchMedia(100).catch(() => []),
        fetchHomepageConfig().catch(() => null),
        fetchSiteSettings().catch(() => null),
        fetchUsers(token).catch(err => { if (err.status === 401) sessionExpired = true; return []; }),
        fetchAgentKeys(token).catch(err => { if (err.status === 401) sessionExpired = true; return []; }),
        fetchGoogleDriveStatus(token).catch(() => null)
      ]);

      if (sessionExpired) {
        showNotification('เซสชันผู้ดูแลระบบหมดอายุแล้ว กรุณาเข้าสู่ระบบใหม่อีกครั้ง', 'error');
        if (onLogout) {
          setTimeout(() => onLogout(), 2500);
        }
        return;
      }

      if (statsData) {
        setStats(statsData);
        if (statsData.must_change_password) {
          setMustChangePassword(true);
        }
      }
      if (postsData) setPosts(Array.isArray(postsData) ? postsData : []);
      if (categoriesData) setCategories(Array.isArray(categoriesData) ? categoriesData : []);
      if (pagesData) setPages(Array.isArray(pagesData) ? pagesData : []);
      if (Array.isArray(menuData) && menuData.length > 0) {
        setNavMenuParents(
          menuData
            .filter((item) => item && item.id)
            .map((item) => ({ id: item.id, title: item.title || item.id, type: item.type || 'route' }))
        );
      }
      if (mediaData) setMediaList(Array.isArray(mediaData) ? mediaData : []);
      if (homeData) setHomepageConfigState(homeData);
      if (settingsData) {
        setSiteSettingsState(settingsData);
        setDataVersion((v) => v + 1);
      }
      if (usersData) setUsers(Array.isArray(usersData) ? usersData : []);
      if (keysData) setAgentKeys(Array.isArray(keysData) ? keysData : []);
      if (gdriveStatusData) setDriveStatus(gdriveStatusData);
      // Background non-blocking update check for admins
      checkSystemUpdate(token, false)
        .then((u) => {
          if (u) setUpdateInfo(u);
        })
        .catch(() => {});
    } catch (err) {
      console.error('Error loading dashboard data:', err);
      showNotification('เกิดข้อผิดพลาดในการโหลดข้อมูล', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleForceChangePassword = async (e) => {
    e.preventDefault();
    setForcePasswordError('');

    if (!forceOldPassword.trim()) {
      setForcePasswordError('กรุณากรอกรหัสผ่านเดิม');
      return;
    }
    if (forceNewPassword.length < 4) {
      setForcePasswordError('รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 4 ตัวอักษร');
      return;
    }
    if (forceNewPassword === forceOldPassword) {
      setForcePasswordError('รหัสผ่านใหม่ต้องไม่ตรงกับรหัสผ่านเดิม');
      return;
    }
    if (forceNewPassword !== forceConfirmPassword) {
      setForcePasswordError('รหัสผ่านใหม่และการยืนยันไม่ตรงกัน');
      return;
    }

    setForcePasswordLoading(true);
    try {
      await adminChangePassword(forceOldPassword, forceNewPassword, token);
      setMustChangePassword(false);
      showNotification('ตั้งรหัสผ่านใหม่สำเร็จแล้ว สามารถเริ่มใช้งานระบบได้ทันที');
      const updatedStats = await fetchAdminStats(token);
      setStats(updatedStats);
    } catch (err) {
      console.error('Failed to change initial password:', err);
      setForcePasswordError(err.message || 'เปลี่ยนรหัสผ่านไม่สำเร็จ กรุณาตรวจสอบรหัสผ่านเดิม');
    } finally {
      setForcePasswordLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, [token]);

  // Handle Post Modal Open
  const handleOpenCreatePost = async () => {
    setEditingPost(null);
    setPostContentTab('write');
    setShowPostAdvanced(false);
    const initial = {
      title: '',
      slug: '',
      category: categories[0]?.name || 'วิชาการ',
      summary: '',
      layout_type: 'blocks',
      layout_data: '[]',
      content: '',
      image_url: '',
      status: 'published',
      author: stats?.school_name || 'งานประชาสัมพันธ์'
    };
    const draftKey = 'school_cms_draft_post_new';
    let nextData = initial;
    try {
      const savedDraft = localStorage.getItem(draftKey);
      if (savedDraft) {
        const parsed = JSON.parse(savedDraft);
        if (parsed && typeof parsed === 'object') {
          const restore = await confirm({
            title: 'พบฉบับร่างข่าวสารที่ยังไม่บันทึก',
            message: 'ต้องการกู้คืนฉบับร่างข่าวสารที่คุณเขียนค้างไว้ก่อนหน้านี้หรือไม่?',
            confirmLabel: 'กู้คืนฉบับร่าง',
            cancelLabel: 'เริ่มเขียนใหม่',
          });
          if (restore) {
            nextData = { ...initial, ...parsed };
          } else {
            localStorage.removeItem(draftKey);
          }
        }
      }
    } catch {
      // ignore storage errors
    }
    postInitialSnapshotRef.current = JSON.stringify(initial);
    setPostFormData(nextData);
    setPostModalOpen(true);
  };

  const handleOpenEditPost = async (post) => {
    setEditingPost(post);
    setPostContentTab('write');
    setShowPostAdvanced(false);
    const hasBlocks =
      post.layout_type === 'blocks' &&
      typeof post.layout_data === 'string' &&
      post.layout_data.trim().length > 0 &&
      post.layout_data.trim() !== '[]';
    const layoutData = hasBlocks
      ? post.layout_data
      : JSON.stringify(convertMarkdownToUnifiedBlocks(post.content || ''));
    const initial = {
      title: post.title || '',
      slug: post.slug || '',
      category: post.category || categories[0]?.name || 'วิชาการ',
      summary: post.summary || '',
      layout_type: 'blocks',
      layout_data: layoutData,
      content: post.content || '',
      image_url: post.image_url || '',
      status: post.status || 'published',
      author: post.author || stats?.school_name || 'งานประชาสัมพันธ์'
    };
    const draftKey = `school_cms_draft_post_${post.id}`;
    let nextData = initial;
    try {
      const savedDraft = localStorage.getItem(draftKey);
      if (savedDraft) {
        const parsed = JSON.parse(savedDraft);
        if (parsed && typeof parsed === 'object') {
          const restore = await confirm({
            title: 'พบฉบับร่างการแก้ไขข่าวสาร',
            message: 'ต้องการกู้คืนข้อมูลการแก้ไขที่คุณทำค้างไว้ก่อนหน้านี้หรือไม่?',
            confirmLabel: 'กู้คืนฉบับร่าง',
            cancelLabel: 'ใช้ข้อมูลล่าสุด',
          });
          if (restore) {
            nextData = { ...initial, ...parsed };
          } else {
            localStorage.removeItem(draftKey);
          }
        }
      }
    } catch {
      // ignore storage errors
    }
    postInitialSnapshotRef.current = JSON.stringify(initial);
    setPostFormData(nextData);
    setPostModalOpen(true);
  };

  const handleSavePost = async (e) => {
    e.preventDefault();
    if (!postFormData.title.trim()) {
      showNotification('กรุณากรอกหัวข้อข่าว', 'error');
      return;
    }

    setSubmittingPost(true);
    try {
      // Auto-generate slug if empty
      const payload = {
        ...postFormData,
        slug: postFormData.slug.trim() || `post-${Date.now()}`
      };
      if (payload.layout_type === 'blocks') {
        const extracted = extractTextFromBlocks(payload.layout_data);
        if (!payload.content?.trim() && extracted) {
          payload.content = extracted;
        }
      }

      if (editingPost) {
        await updatePost(editingPost.id, payload, token);
        showNotification('บันทึกการแก้ไขข่าวสารเรียบร้อยแล้ว');
      } else {
        await createPost(payload, token);
        showNotification('สร้างข่าวสารใหม่เรียบร้อยแล้ว');
      }

      try {
        localStorage.removeItem(editingPost ? `school_cms_draft_post_${editingPost.id}` : 'school_cms_draft_post_new');
      } catch {
        // ignore storage errors
      }
      postInitialSnapshotRef.current = '';
      setPostModalOpen(false);
      const updatedPosts = await fetchPosts({ limit: 100 });
      setPosts(updatedPosts);
      const updatedStats = await fetchAdminStats(token);
      setStats(updatedStats);
    } catch (err) {
      console.error('Failed to save post:', err);
      showNotification(err.message || 'บันทึกข่าวสารไม่สำเร็จ', 'error');
    } finally {
      setSubmittingPost(false);
    }
  };

  const handlePdfUploadToPost = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPostPdf(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('alt_text', file.name);
      const res = await uploadMedia(formData, token);

      const docTitle = file.name.replace(/\.pdf$/i, '');
      const markdownTag = `\n\n[${docTitle}.pdf](${res.url})\n\n`;

      setPostFormData((prev) => ({
        ...prev,
        content: (prev.content ? prev.content.trimEnd() : '') + markdownTag
      }));
      showNotification(`แนบไฟล์ PDF "${file.name}" สำเร็จแล้ว`);
      fetchMedia(100).then(setMediaList).catch(() => {});
    } catch (err) {
      console.error('Failed to upload PDF:', err);
      showNotification(err.message || 'อัปโหลดไฟล์ PDF ล้มเหลว', 'error');
    } finally {
      setUploadingPostPdf(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleImgUploadToPost = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPostImg(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('alt_text', file.name);
      const res = await uploadMedia(formData, token);

      const imgAlt = file.name.replace(/\.[^/.]+$/, '');
      const markdownTag = `\n\n![${imgAlt}](${res.url})\n\n`;

      setPostFormData((prev) => ({
        ...prev,
        content: (prev.content ? prev.content.trimEnd() : '') + markdownTag
      }));
      showNotification(`แทรกรูปภาพ "${file.name}" สำเร็จแล้ว`);
      fetchMedia(100).then(setMediaList).catch(() => {});
    } catch (err) {
      console.error('Failed to upload image:', err);
      showNotification(err.message || 'อัปโหลดรูปภาพล้มเหลว', 'error');
    } finally {
      setUploadingPostImg(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleDeletePost = async (id, title) => {
    const ok = await confirm({
      title: 'ยืนยันการลบข่าวสาร',
      message: `คุณต้องการลบข่าว "${title}" หรือไม่?\nการลบนี้ไม่สามารถย้อนกลับได้`,
      confirmLabel: 'ลบข่าวสาร',
      cancelLabel: 'ยกเลิก',
      tone: 'danger',
    });
    if (!ok) return;

    try {
      await deletePost(id, token);
      showNotification('ลบข่าวสารสำเร็จ');
      setPosts(posts.filter((p) => p.id !== id));
      const updatedStats = await fetchAdminStats(token);
      setStats(updatedStats);
    } catch (err) {
      console.error('Failed to delete post:', err);
      showNotification(err.message || 'ลบข่าวสารไม่สำเร็จ', 'error');
    }
  };

  // Category Management Handlers
  const handleCreateCategory = async (e) => {
    e?.preventDefault();
    const name = newCategoryName.trim();
    if (!name) {
      showNotification('กรุณาระบุชื่อหมวดหมู่', 'error');
      return;
    }
    setCategoryLoading(true);
    try {
      await createCategory({ name }, token);
      showNotification(`เพิ่มหมวดหมู่ "${name}" สำเร็จ`);
      setNewCategoryName('');
      const updatedCats = await fetchCategories();
      setCategories(Array.isArray(updatedCats) ? updatedCats : []);
    } catch (err) {
      console.error('Failed to create category:', err);
      showNotification(err.message || 'เพิ่มหมวดหมู่ไม่สำเร็จ', 'error');
    } finally {
      setCategoryLoading(false);
    }
  };

  const handleUpdateCategory = async (catId, newName) => {
    const name = newName.trim();
    if (!name) return;
    setCategoryLoading(true);
    try {
      await updateCategory(catId, { name }, token);
      showNotification('แก้ไขหมวดหมู่สำเร็จ');
      setEditingCategoryId(null);
      setEditingCategoryName('');
      const [updatedCats, updatedPosts] = await Promise.all([
        fetchCategories().catch(() => []),
        fetchPosts({ limit: 100 }).catch(() => [])
      ]);
      setCategories(Array.isArray(updatedCats) ? updatedCats : []);
      setPosts(Array.isArray(updatedPosts) ? updatedPosts : []);
    } catch (err) {
      console.error('Failed to update category:', err);
      showNotification(err.message || 'แก้ไขหมวดหมู่ไม่สำเร็จ', 'error');
    } finally {
      setCategoryLoading(false);
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (cat.name === 'ทั่วไป') {
      showNotification('ไม่สามารถลบหมวดหมู่เริ่มต้น "ทั่วไป" ได้', 'error');
      return;
    }
    const ok = await confirm({
      title: 'ยืนยันการลบหมวดหมู่',
      message: `ยืนยันการลบหมวดหมู่ "${cat.name}" หรือไม่?\n\nหมายเหตุ: ข่าวสารที่อยู่ในหมวดหมู่นี้ทั้งหมด (${cat.posts_count || 0} ข่าว) จะถูกย้ายไปอยู่หมวดหมู่ "ทั่วไป" โดยอัตโนมัติ`,
      confirmLabel: 'ลบหมวดหมู่',
      cancelLabel: 'ยกเลิก',
      tone: 'danger',
    });
    if (!ok) return;
    setCategoryLoading(true);
    try {
      await deleteCategory(cat.id, token);
      showNotification(`ลบหมวดหมู่ "${cat.name}" สำเร็จ`);
      const [updatedCats, updatedPosts] = await Promise.all([
        fetchCategories().catch(() => []),
        fetchPosts({ limit: 100 }).catch(() => [])
      ]);
      setCategories(Array.isArray(updatedCats) ? updatedCats : []);
      setPosts(Array.isArray(updatedPosts) ? updatedPosts : []);
    } catch (err) {
      console.error('Failed to delete category:', err);
      showNotification(err.message || 'ลบหมวดหมู่ไม่สำเร็จ', 'error');
    } finally {
      setCategoryLoading(false);
    }
  };

  // Helper to render icon preview
  const renderMenuIconPreview = (iconName) => {
    switch (iconName) {
      case 'Home': return <Home className="w-5 h-5 text-emerald-600" />;
      case 'Building2': return <Building2 className="w-5 h-5 text-emerald-600" />;
      case 'Newspaper': return <Newspaper className="w-5 h-5 text-emerald-600" />;
      case 'Sparkles': return <Sparkles className="w-5 h-5 text-emerald-600" />;
      case 'Phone': return <Phone className="w-5 h-5 text-emerald-600" />;
      case 'GraduationCap': return <GraduationCap className="w-5 h-5 text-emerald-600" />;
      case 'Users': return <Users className="w-5 h-5 text-emerald-600" />;
      case 'FileText': return <FileText className="w-5 h-5 text-emerald-600" />;
      default: return <Sparkles className="w-5 h-5 text-neutral-400" />;
    }
  };

  const getMenuParentLabel = (parentId) => {
    if (!parentId) return '';
    const found = navMenuParents.find((m) => m.id === parentId);
    return found ? found.title : parentId;
  };

  // Handle Page Modal Open
  const handleOpenCreatePage = async () => {
    setEditingPage(null);
    setShowPageAdvanced(false);
    const initial = {
      title: '',
      slug: '',
      layout_type: 'blocks',
      layout_data: '[]',
      content: '',
      status: 'published',
      show_in_menu: false,
      show_in_bottom_nav: false,
      menu_title: '',
      menu_order: 0,
      menu_parent: '',
      menu_icon: ''
    };
    const draftKey = 'school_cms_draft_page_new';
    let nextData = initial;
    try {
      const savedDraft = localStorage.getItem(draftKey);
      if (savedDraft) {
        const parsed = JSON.parse(savedDraft);
        if (parsed && typeof parsed === 'object') {
          const restore = await confirm({
            title: 'พบฉบับร่างหน้าเพจที่ยังไม่บันทึก',
            message: 'ต้องการกู้คืนฉบับร่างหน้าเพจที่คุณสร้างค้างไว้ก่อนหน้านี้หรือไม่?',
            confirmLabel: 'กู้คืนฉบับร่าง',
            cancelLabel: 'เริ่มสร้างใหม่',
          });
          if (restore) {
            nextData = { ...initial, ...parsed };
          } else {
            localStorage.removeItem(draftKey);
          }
        }
      }
    } catch {
      // ignore storage errors
    }
    pageInitialSnapshotRef.current = JSON.stringify(initial);
    setPageFormData(nextData);
    setPageModalOpen(true);
  };

  const handleOpenEditPage = async (page) => {
    setEditingPage(page);
    setShowPageAdvanced(false);
    const hasBlocks =
      page.layout_type === 'blocks' &&
      typeof page.layout_data === 'string' &&
      page.layout_data.trim().length > 0 &&
      page.layout_data.trim() !== '[]';
    const layoutData = hasBlocks
      ? page.layout_data
      : JSON.stringify(convertMarkdownToUnifiedBlocks(page.content || ''));
    const initial = {
      title: page.title || '',
      slug: page.slug || '',
      layout_type: 'blocks',
      layout_data: layoutData,
      content: page.content || '',
      status: page.status || 'published',
      show_in_menu: !!page.show_in_menu,
      show_in_bottom_nav: !!page.show_in_bottom_nav,
      menu_title: page.menu_title || '',
      menu_order: Number(page.menu_order) || 0,
      menu_parent: page.menu_parent || '',
      menu_icon: page.menu_icon || ''
    };
    const draftKey = `school_cms_draft_page_${page.id}`;
    let nextData = initial;
    try {
      const savedDraft = localStorage.getItem(draftKey);
      if (savedDraft) {
        const parsed = JSON.parse(savedDraft);
        if (parsed && typeof parsed === 'object') {
          const restore = await confirm({
            title: 'พบฉบับร่างการแก้ไขหน้าเพจ',
            message: 'ต้องการกู้คืนข้อมูลการแก้ไขหน้าเพจที่คุณทำค้างไว้ก่อนหน้านี้หรือไม่?',
            confirmLabel: 'กู้คืนฉบับร่าง',
            cancelLabel: 'ใช้ข้อมูลล่าสุด',
          });
          if (restore) {
            nextData = { ...initial, ...parsed };
          } else {
            localStorage.removeItem(draftKey);
          }
        }
      }
    } catch {
      // ignore storage errors
    }
    pageInitialSnapshotRef.current = JSON.stringify(initial);
    setPageFormData(nextData);
    setPageModalOpen(true);
  };

  const handleSavePage = async (e) => {
    e.preventDefault();
    if (!pageFormData.title.trim() || !pageFormData.slug.trim()) {
      showNotification('กรุณากรอกชื่อหน้าเพจและ Slug', 'error');
      return;
    }

    setSubmittingPage(true);
    try {
      const payload = {
        ...pageFormData,
        menu_title: (pageFormData.menu_title || '').trim(),
        menu_parent: (pageFormData.menu_parent || '').trim(),
        menu_order: Number(pageFormData.menu_order) || 0
      };
      if (payload.layout_type === 'blocks') {
        const extracted = extractTextFromBlocks(payload.layout_data);
        if (!payload.content?.trim() && extracted) {
          payload.content = extracted;
        }
      }
      if (editingPage) {
        await updatePage(editingPage.id, payload, token);
        showNotification('แก้ไขหน้าเพจเรียบร้อยแล้ว');
      } else {
        await createPage(payload, token);
        showNotification('สร้างหน้าเพจใหม่เรียบร้อยแล้ว');
      }

      try {
        localStorage.removeItem(editingPage ? `school_cms_draft_page_${editingPage.id}` : 'school_cms_draft_page_new');
      } catch {
        // ignore storage errors
      }
      pageInitialSnapshotRef.current = '';
      setPageModalOpen(false);
      const [updatedPages, updatedMenu] = await Promise.all([
        fetchPages(),
        fetchMenu().catch(() => [])
      ]);
      setPages(updatedPages);
      if (Array.isArray(updatedMenu) && updatedMenu.length > 0) {
        setNavMenuParents(
          updatedMenu
            .filter((item) => item && item.id)
            .map((item) => ({ id: item.id, title: item.title || item.id, type: item.type || 'route' }))
        );
      }
      const updatedStats = await fetchAdminStats(token);
      setStats(updatedStats);
    } catch (err) {
      console.error('Failed to save page:', err);
      showNotification(err.message || 'บันทึกหน้าเพจไม่สำเร็จ', 'error');
    } finally {
      setSubmittingPage(false);
    }
  };

  const handleDeletePage = async (id, title) => {
    const ok = await confirm({
      title: 'ยืนยันการลบหน้าเพจ',
      message: `คุณต้องการลบหน้า "${title}" หรือไม่?\nการลบนี้ไม่สามารถย้อนกลับได้`,
      confirmLabel: 'ลบหน้าเพจ',
      cancelLabel: 'ยกเลิก',
      tone: 'danger',
    });
    if (!ok) return;

    try {
      await deletePage(id, token);
      showNotification('ลบหน้าเพจสำเร็จ');
      setPages(pages.filter((p) => p.id !== id));
      const updatedStats = await fetchAdminStats(token);
      setStats(updatedStats);
    } catch (err) {
      console.error('Failed to delete page:', err);
      showNotification(err.message || 'ลบหน้าเพจไม่สำเร็จ', 'error');
    }
  };

  // Handle Media Upload
  const handleUploadMedia = async (e) => {
    e.preventDefault();
    if (!uploadFile) {
      showNotification('กรุณาเลือกไฟล์ภาพที่ต้องการอัปโหลด', 'error');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', uploadFile);
      if (uploadAlt) formData.append('alt_text', uploadAlt);

      const res = await uploadMedia(formData, token);
      showNotification('อัปโหลดไฟล์สำเร็จ');
      setUploadFile(null);
      setUploadAlt('');
      // Refresh media list
      const updatedMedia = await fetchMedia(100);
      setMediaList(updatedMedia);
    } catch (err) {
      console.error('Failed to upload media:', err);
      showNotification(err.message || 'อัปโหลดไฟล์ไม่สำเร็จ', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteMedia = async (id) => {
    const ok = await confirm({
      title: 'ยืนยันการลบรูปภาพ',
      message: 'คุณต้องการลบรูปภาพนี้ออกจากระบบหรือไม่? หากมีข่าวหรือหน้าที่ใช้รูปนี้อยู่ รูปอาจไม่แสดงผล',
      confirmLabel: 'ลบรูปภาพ',
      cancelLabel: 'ยกเลิก',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await deleteMedia(id, token);
      showNotification('ลบรูปภาพสำเร็จ');
      setMediaList(mediaList.filter((m) => m.id !== id));
    } catch (err) {
      console.error('Failed to delete media:', err);
      showNotification(err.message || 'ลบรูปภาพไม่สำเร็จ', 'error');
    }
  };

  const copyToClipboard = (text, mediaId = null) => {
    navigator.clipboard.writeText(text);
    if (mediaId) {
      setCopiedMediaId(mediaId);
      setTimeout(() => setCopiedMediaId(null), 2000);
    } else {
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    }
    showNotification('คัดลอก URL เรียบร้อยแล้ว');
  };

  // Handle Password Change
  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!oldPassword) {
      showNotification('กรุณากรอกรหัสผ่านเดิม', 'error');
      return;
    }
    if (newPassword.length < 4) {
      showNotification('รหัสผ่านใหม่ต้องมีอย่างน้อย 4 ตัวอักษร', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showNotification('รหัสผ่านใหม่และการยืนยันไม่ตรงกัน', 'error');
      return;
    }

    setPasswordLoading(true);
    try {
      await adminChangePassword(oldPassword, newPassword, token);
      showNotification('เปลี่ยนรหัสผ่านสำเร็จแล้ว กรุณาจำรหัสผ่านใหม่ของคุณ');
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      console.error('Failed to change password:', err);
      showNotification(err.message || 'เปลี่ยนรหัสผ่านไม่สำเร็จ', 'error');
    } finally {
      setPasswordLoading(false);
    }
  };

  // Handle Save Site Settings
  const handleSaveSiteSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      // Keep school_profile_json mirrored with top-level identity fields (Single Source of Truth)
      let payload = { ...siteSettings };
      try {
        const existingProfile =
          siteSettings?.school_profile_json && typeof siteSettings.school_profile_json === 'string'
            ? JSON.parse(siteSettings.school_profile_json)
            : {};
        if (existingProfile && typeof existingProfile === 'object') {
          payload.school_profile_json = JSON.stringify({
            ...existingProfile,
            abbreviation: (siteSettings.school_short_name || '').trim(),
            schoolFullName: (siteSettings.school_name || '').trim(),
            subtitle: (siteSettings.school_subtitle || '').trim(),
            emblem2d: (siteSettings.logo_url || '').trim(),
            motto: (siteSettings.school_motto || '').trim(),
            vision: (siteSettings.school_vision || '').trim(),
          });
        }
      } catch {
        // leave school_profile_json untouched if malformed
      }

      const updated = await updateSiteSettings(payload, { 'X-Admin-Token': token });
      const savedSettings = updated?.settings || updated;
      setSiteSettingsState(savedSettings);
      onSiteSettingsUpdated?.(savedSettings);
      applySchoolTheme({
        preset: savedSettings?.theme_preset || 'emerald',
        primaryColor: savedSettings?.theme_primary_color || '#059669',
        secondaryColor: savedSettings?.theme_secondary_color || '#0D9488',
      });
      showNotification('บันทึกการตั้งค่าเว็บไซต์สำเร็จ');
    } catch (err) {
      console.error('Failed to save settings:', err);
      showNotification(err.message || 'บันทึกการตั้งค่าไม่สำเร็จ', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  // Partial settings patch save (used by E-Service / Personnel / Profile managers)
  const handleSaveSettingsPatch = async (patch, successMsg = 'บันทึกข้อมูลสำเร็จ') => {
    setSavingSettings(true);
    try {
      const updated = await updateSiteSettings(patch, { 'X-Admin-Token': token });
      const savedSettings = updated?.settings || updated;
      setSiteSettingsState(savedSettings);
      onSiteSettingsUpdated?.(savedSettings);
      showNotification(successMsg);
      return true;
    } catch (err) {
      console.error('Failed to save settings patch:', err);
      showNotification(err.message || 'บันทึกข้อมูลไม่สำเร็จ', 'error');
      return false;
    } finally {
      setSavingSettings(false);
    }
  };

  // Keep mediaList in sync when an inline image picker uploads a new file
  const handleMediaUploadedFromField = (newMedia) => {
    if (newMedia && newMedia.url) {
      setMediaList((prev) => [newMedia, ...(Array.isArray(prev) ? prev : [])]);
    } else {
      fetchMedia(100).then((list) => setMediaList(Array.isArray(list) ? list : [])).catch(() => {});
    }
  };

  // Handle Save Homepage Config
  const handleSaveHomepageConfig = async (e) => {
    e.preventDefault();
    setSavingHomepage(true);
    try {
      const updated = await updateHomepageConfig(homepageConfig, token);
      const savedConfig = updated?.config || updated;
      setHomepageConfigState(savedConfig);
      try {
        localStorage.setItem('school_cms_homepage_config', JSON.stringify(savedConfig));
      } catch {
        // ignore storage errors
      }
      showNotification('บันทึกการตั้งค่าหน้าแรกสำเร็จ');
    } catch (err) {
      console.error('Failed to save homepage config:', err);
      showNotification(err.message || 'บันทึกการตั้งค่าไม่สำเร็จ', 'error');
    } finally {
      setSavingHomepage(false);
    }
  };

  // User Handlers
  const handleOpenCreateUser = () => {
    setEditingUser(null);
    setUserFormData({
      username: '',
      name: '',
      role: 'admin',
      password: ''
    });
    setUserModalOpen(true);
  };

  const handleOpenEditUser = (user) => {
    setEditingUser(user);
    setUserFormData({
      username: user.username,
      name: user.name,
      role: user.role,
      password: ''
    });
    setUserModalOpen(true);
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    if (!userFormData.name.trim()) {
      showNotification('กรุณากรอกชื่อผู้ใช้', 'error');
      return;
    }
    if (!editingUser && !userFormData.username.trim()) {
      showNotification('กรุณากรอกชื่อบัญชี (Username)', 'error');
      return;
    }
    if (!editingUser && (!userFormData.password || userFormData.password.length < 4)) {
      showNotification('รหัสผ่านต้องมีความยาวอย่างน้อย 4 ตัวอักษร', 'error');
      return;
    }

    setSubmittingUser(true);
    try {
      if (editingUser) {
        const payload = {
          name: userFormData.name.trim(),
          role: userFormData.role,
        };
        if (userFormData.password && userFormData.password.trim()) {
          payload.password = userFormData.password.trim();
        }
        const updated = await updateUser(editingUser.id, payload, token);
        setUsers(users.map(u => u.id === editingUser.id ? updated : u));
        showNotification('อัปเดตข้อมูลผู้ใช้เรียบร้อยแล้ว');
      } else {
        const created = await createUser({
          username: userFormData.username.trim(),
          password: userFormData.password.trim(),
          name: userFormData.name.trim(),
          role: userFormData.role
        }, token);
        setUsers([...users, created]);
        showNotification('สร้างผู้ใช้งานใหม่เรียบร้อยแล้ว');
      }
      setUserModalOpen(false);
    } catch (err) {
      console.error('Error saving user:', err);
      showNotification(err.message || 'บันทึกผู้ใช้ไม่สำเร็จ', 'error');
    } finally {
      setSubmittingUser(false);
    }
  };

  const handleDeleteUser = async (user) => {
    const ok = await confirm({
      title: 'ยืนยันการลบผู้ใช้งาน',
      message: `คุณต้องการลบผู้ใช้ "${user.name}" (${user.username}) หรือไม่?`,
      confirmLabel: 'ลบผู้ใช้งาน',
      cancelLabel: 'ยกเลิก',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await deleteUser(user.id, token);
      setUsers(users.filter(u => u.id !== user.id));
      showNotification('ลบผู้ใช้เรียบร้อยแล้ว');
    } catch (err) {
      console.error('Error deleting user:', err);
      showNotification(err.message || 'ลบผู้ใช้ไม่สำเร็จ', 'error');
    }
  };

  // Agent Key Handlers
  const handleOpenCreateKey = () => {
    setEditingKey(null);
    setKeyFormData({ name: '', description: '', author_name: '' });
    setNewlyCreatedKey(null);
    setKeyModalOpen(true);
  };

  const handleOpenEditKey = (key) => {
    setEditingKey(key);
    setKeyFormData({
      name: key.name || '',
      description: key.description || '',
      author_name: key.author_name || ''
    });
    setNewlyCreatedKey(null);
    setKeyModalOpen(true);
  };

  const handleSaveKey = async (e) => {
    e.preventDefault();
    if (!keyFormData.name.trim()) {
      showNotification('กรุณาระบุชื่อเรียก API Key', 'error');
      return;
    }

    setSubmittingKey(true);
    try {
      if (editingKey) {
        const updated = await updateAgentKey(editingKey.id, keyFormData, token);
        setAgentKeys(agentKeys.map(k => k.id === editingKey.id ? updated : k));
        showNotification('อัปเดตข้อมูล API Key สำเร็จ');
        setKeyModalOpen(false);
        setEditingKey(null);
      } else {
        const res = await createAgentKey(keyFormData, token);
        if (res.key) {
          setNewlyCreatedKey(res.key);
          setAgentKeys([res.key, ...agentKeys]);
          showNotification('สร้าง API Key ใหม่สำเร็จ');
          fetchAdminStats(token).then(s => setStats(s)).catch(() => {});
        }
      }
    } catch (err) {
      console.error('Error saving agent key:', err);
      showNotification(err.message || (editingKey ? 'อัปเดต API Key ไม่สำเร็จ' : 'สร้าง API Key ไม่สำเร็จ'), 'error');
    } finally {
      setSubmittingKey(false);
    }
  };

  const handleDeleteAgentKey = async (key) => {
    const ok = await confirm({
      title: 'ยืนยันการเพิกถอนรหัสเชื่อมต่อ AI',
      message: `คุณต้องการเพิกถอน/ลบรหัส "${key.name}" หรือไม่?\nโปรแกรม AI ที่ใช้รหัสนี้จะไม่สามารถเข้าถึงระบบได้อีก`,
      confirmLabel: 'เพิกถอนและลบ',
      cancelLabel: 'ยกเลิก',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await deleteAgentKey(key.id, token);
      setAgentKeys(agentKeys.filter(k => k.id !== key.id));
      showNotification('ลบและเพิกถอน API Key สำเร็จ');
      fetchAdminStats(token).then(s => setStats(s)).catch(() => {});
    } catch (err) {
      console.error('Error deleting agent key:', err);
      showNotification(err.message || 'ลบ API Key ไม่สำเร็จ', 'error');
    }
  };

  const handleToggleAgentKey = async (key) => {
    try {
      const updated = await toggleAgentKey(key.id, token);
      setAgentKeys(agentKeys.map(k => k.id === key.id ? updated : k));
      showNotification(updated.is_active ? 'เปิดใช้งาน API Key แล้ว' : 'ปิดใช้งาน API Key ชั่วคราวแล้ว');
      fetchAdminStats(token).then(s => setStats(s)).catch(() => {});
    } catch (err) {
      console.error('Error toggling agent key:', err);
      showNotification(err.message || 'เปลี่ยนสถานะ API Key ไม่สำเร็จ', 'error');
    }
  };

  // Filtered & Sorted Posts
  const filteredPosts = posts
    .filter((p) => {
      const matchCategory = postCategoryFilter === 'ทั้งหมด' || p.category === postCategoryFilter;
      const matchStatus =
        postStatusFilter === 'all' ||
        (postStatusFilter === 'published' && p.status === 'published') ||
        (postStatusFilter === 'draft' && p.status !== 'published');
      const matchSearch =
        postSearch === '' ||
        p.title?.toLowerCase().includes(postSearch.toLowerCase()) ||
        p.summary?.toLowerCase().includes(postSearch.toLowerCase());
      return matchCategory && matchStatus && matchSearch;
    })
    .sort((a, b) => {
      if (postSortBy === 'views') {
        return (Number(b.views) || 0) - (Number(a.views) || 0);
      }
      const dateA = a.created_at ? new Date(a.created_at).getTime() : 0;
      const dateB = b.created_at ? new Date(b.created_at).getTime() : 0;
      return postSortBy === 'oldest' ? dateA - dateB : dateB - dateA;
    });

  // Reset admin post page when filter changes
  useEffect(() => {
    setAdminPostPage(1);
    setSelectedPostIds([]);
  }, [postCategoryFilter, postStatusFilter, postSortBy, postSearch]);

  const totalAdminPostPages = Math.ceil(filteredPosts.length / adminPostsPerPage) || 1;
  const paginatedAdminPosts = filteredPosts.slice(
    (adminPostPage - 1) * adminPostsPerPage,
    adminPostPage * adminPostsPerPage
  );

  // Derived real stats for Overview cards
  const publishedPostsCount = posts.filter((p) => p.status === 'published').length;
  const draftPostsCount = posts.length - publishedPostsCount;
  const publishedPagesCount = pages.filter((p) => p.status === 'published').length;
  const draftPagesCount = pages.length - publishedPagesCount;
  const latestPostDateText = (() => {
    const timestamps = posts
      .map((p) => (p.created_at ? new Date(p.created_at).getTime() : 0))
      .filter((t) => t > 0);
    if (timestamps.length === 0) return 'ยังไม่มีข่าวสาร';
    const latest = new Date(Math.max(...timestamps));
    const diffDays = Math.floor((Date.now() - latest.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) return 'อัปเดตล่าสุดวันนี้';
    if (diffDays === 1) return 'อัปเดตล่าสุดเมื่อวาน';
    return `ล่าสุด ${latest.toLocaleDateString('th-TH')}`;
  })();

  const toggleSelectPost = (id) => {
    setSelectedPostIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllVisiblePosts = () => {
    const visibleIds = paginatedAdminPosts.map((p) => p.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedPostIds.includes(id));
    if (allSelected) {
      setSelectedPostIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedPostIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleBulkPostStatus = async (nextStatus) => {
    if (selectedPostIds.length === 0) return;
    const label = nextStatus === 'published' ? 'เผยแพร่' : 'เปลี่ยนเป็นฉบับร่าง';
    const ok = await confirm({
      title: `ยืนยันการ${label} ${selectedPostIds.length} ข่าว`,
      message: `ต้องการ${label}ข่าวสารที่เลือกทั้งหมด ${selectedPostIds.length} รายการหรือไม่?`,
      confirmLabel: label,
      cancelLabel: 'ยกเลิก',
    });
    if (!ok) return;

    setBulkPostLoading(true);
    try {
      const targetPosts = posts.filter((p) => selectedPostIds.includes(p.id));
      await Promise.all(
        targetPosts.map((post) =>
          updatePost(
            post.id,
            {
              title: post.title,
              slug: post.slug,
              category: post.category,
              summary: post.summary || '',
              content: post.content || '',
              layout_type: post.layout_type || 'blocks',
              layout_data: post.layout_data || '[]',
              image_url: post.image_url || '',
              author: post.author || '',
              status: nextStatus,
            },
            token
          )
        )
      );
      setPosts((prev) =>
        prev.map((p) => (selectedPostIds.includes(p.id) ? { ...p, status: nextStatus } : p))
      );
      setSelectedPostIds([]);
      showNotification(`${label}สำเร็จ ${targetPosts.length} รายการ`);
    } catch (err) {
      console.error('Bulk status update failed:', err);
      showNotification(err.message || 'ไม่สามารถเปลี่ยนสถานะหลายรายการได้', 'error');
    } finally {
      setBulkPostLoading(false);
    }
  };

  const handleBulkDeletePosts = async () => {
    if (selectedPostIds.length === 0) return;
    const ok = await confirm({
      title: `ยืนยันการลบ ${selectedPostIds.length} ข่าว`,
      message: `คุณต้องการลบข่าวสารที่เลือกทั้งหมด ${selectedPostIds.length} รายการหรือไม่?\nการลบนี้ไม่สามารถย้อนกลับได้`,
      confirmLabel: 'ลบทั้งหมดที่เลือก',
      cancelLabel: 'ยกเลิก',
      tone: 'danger',
    });
    if (!ok) return;

    setBulkPostLoading(true);
    try {
      await Promise.all(selectedPostIds.map((id) => deletePost(id, token)));
      setPosts((prev) => prev.filter((p) => !selectedPostIds.includes(p.id)));
      setSelectedPostIds([]);
      showNotification(`ลบข่าวสารสำเร็จ ${selectedPostIds.length} รายการ`);
      const updatedStats = await fetchAdminStats(token);
      setStats(updatedStats);
    } catch (err) {
      console.error('Bulk delete failed:', err);
      showNotification(err.message || 'ไม่สามารถลบข่าวสารที่เลือกได้', 'error');
    } finally {
      setBulkPostLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-100/70 text-neutral-800 flex flex-col font-sans text-sm">
      {confirmDialog}

      {/* Top Notification Toast */}
      {notification && (
        <div
          role={notification.type === 'error' ? 'alert' : 'status'}
          aria-live={notification.type === 'error' ? 'assertive' : 'polite'}
          className={`fixed top-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-[60] px-4 py-3 rounded-2xl shadow-xl border flex items-center gap-3 transition-all text-sm font-medium ${
            notification.type === 'error'
              ? 'bg-red-600 text-white border-red-700'
              : 'bg-emerald-700 text-white border-emerald-800'
          }`}
        >
          {notification.type === 'error' ? <AlertCircle className="w-5 h-5 shrink-0" /> : <Check className="w-5 h-5 shrink-0" />}
          <span className="flex-1">{notification.message}</span>
          <button
            type="button"
            onClick={() => setNotification(null)}
            aria-label="ปิดการแจ้งเตือน"
            className="p-1 rounded-lg hover:bg-white/20 transition cursor-pointer shrink-0 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Admin Navbar */}
      <header className="bg-neutral-900 text-white border-b border-neutral-800 sticky top-0 z-30 shadow-md">
        <div className="w-full px-3 sm:px-5 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              className="lg:hidden p-2 -ml-1 rounded-xl text-neutral-300 hover:text-white hover:bg-neutral-800 transition cursor-pointer shrink-0"
              aria-label="เปิดเมนู"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shadow-sm shrink-0">
              {(stats?.school_short_name || stats?.school_name || 'S').charAt(0)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="font-bold text-xs sm:text-sm tracking-tight text-white truncate max-w-[140px] sm:max-w-xs md:max-w-none">
                  {stats?.school_name || 'ระบบจัดการเว็บไซต์โรงเรียน'}
                </span>
              </div>
              <p className="text-xs sm:text-[11px] text-neutral-400 truncate hidden sm:block">ระบบบริหารจัดการเว็บไซต์โรงเรียน</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              onClick={onViewSite}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-medium flex items-center gap-1.5 transition cursor-pointer border border-neutral-700"
              title="ดูหน้าเว็บหลัก"
            >
              <Globe className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="hidden sm:inline">ดูหน้าเว็บหลัก</span>
            </button>

            <button
              onClick={loadAllData}
              title="โหลดข้อมูลล่าสุด"
              aria-label="โหลดข้อมูลล่าสุด"
              className="hidden sm:flex p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-neutral-800 transition cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:outline-none"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
            </button>

            {/* User Profile Dropdown */}
            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 pl-2 pr-2 sm:pr-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs transition cursor-pointer"
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
              >
                <span className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
                  <User className="w-3.5 h-3.5" />
                </span>
                <span className="hidden md:inline font-medium text-neutral-100 max-w-[120px] truncate">
                  {currentUser?.name || currentUser?.username || 'ผู้ดูแลระบบ'}
                </span>
                <ChevronDown className={`w-3.5 h-3.5 text-neutral-400 transition-transform ${profileMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-2xl bg-white text-neutral-800 border border-neutral-200 shadow-xl py-1.5 z-50 overflow-hidden"
                >
                  <div className="px-3.5 py-2.5 border-b border-neutral-100">
                    <p className="text-xs font-bold text-neutral-900 truncate">
                      {currentUser?.name || currentUser?.username || 'ผู้ดูแลระบบ'}
                    </p>
                    <p className="text-[11px] text-neutral-500 mt-0.5">
                      สิทธิ์การใช้งาน: {isAdmin ? 'ผู้ดูแลระบบ' : 'เจ้าหน้าที่แก้ไขเนื้อหา'}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => navigateTo('settings', 'account')}
                    className="w-full px-3.5 py-2.5 text-left text-xs font-medium text-neutral-700 hover:bg-neutral-50 flex items-center gap-2.5 transition cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>เปลี่ยนรหัสผ่านของฉัน</span>
                  </button>
                  <div className="my-1 border-t border-neutral-100" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onLogout();
                    }}
                    className="w-full px-3.5 py-2.5 text-left text-xs font-medium text-red-600 hover:bg-red-50 flex items-center gap-2.5 transition cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                    <span>ออกจากระบบ</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Sidebar + Main Content Shell */}
      {(() => {
        const navGroups = [
          {
            label: 'เนื้อหาเว็บไซต์',
            items: [
              { id: 'overview', label: 'ภาพรวม', icon: LayoutDashboard, active: activeTab === 'overview', onClick: () => navigateTo('overview') },
              { id: 'posts', label: 'ข่าวสาร', icon: FileText, badge: posts.length, active: activeTab === 'posts', onClick: () => navigateTo('posts') },
              { id: 'pages', label: 'หน้าเพจ', icon: Files, badge: pages.length, active: activeTab === 'pages', onClick: () => navigateTo('pages') },
              { id: 'media', label: 'คลังสื่อ', icon: ImageIcon, badge: mediaList.length, active: activeTab === 'media', onClick: () => navigateTo('media') },
            ],
          },
          {
            label: 'ข้อมูลโรงเรียน',
            items: [
              { id: 'school_identity', label: 'ข้อมูลพื้นฐาน & ติดต่อ', icon: Phone, active: activeTab === 'settings' && settingsSection === 'identity', onClick: () => navigateTo('settings', 'identity') },
              { id: 'school_data', label: 'ประวัติ บุคลากร & บริการ', icon: Building2, active: activeTab === 'school_data', onClick: () => navigateTo('school_data') },
            ],
          },
          {
            label: 'ตกแต่งหน้าเว็บ',
            items: [
              { id: 'customizer', label: 'จัดวางหน้าแรก', icon: Sliders, active: activeTab === 'customizer', onClick: () => navigateTo('customizer') },
              { id: 'theme', label: 'สีและธีม', icon: Palette, active: activeTab === 'settings' && settingsSection === 'theme', onClick: () => navigateTo('settings', 'theme') },
              ...(isAdmin
                ? [{ id: 'extensions', label: 'ส่วนเสริมหน้าเว็บ', icon: Puzzle, active: activeTab === 'extensions', onClick: () => navigateTo('extensions') }]
                : []),
            ],
          },
          ...(isAdmin
            ? [
                {
                  label: 'ระบบและความปลอดภัย',
                  items: [
                    { id: 'users', label: 'ผู้ใช้งาน & สิทธิ์', icon: Users, badge: users.length, active: activeTab === 'users', onClick: () => navigateTo('users') },
                    { id: 'seo', label: 'การค้นหาและแชร์', icon: Globe, active: activeTab === 'settings' && settingsSection === 'seo', onClick: () => navigateTo('settings', 'seo') },
                    { id: 'backup', label: 'สำรองข้อมูล', icon: Database, active: activeTab === 'settings' && settingsSection === 'backup', onClick: () => navigateTo('settings', 'backup') },
                    { id: 'update', label: 'อัปเดตระบบ', icon: RefreshCw, dot: Boolean(updateInfo?.has_update), active: activeTab === 'settings' && settingsSection === 'update', onClick: () => navigateTo('settings', 'update') },
                    { id: 'agent_keys', label: 'เชื่อมต่อ AI (ขั้นสูง)', icon: Bot, badge: agentKeys.length, active: activeTab === 'agent_keys', onClick: () => navigateTo('agent_keys') },
                  ],
                },
              ]
            : []),
        ];

        const renderNavContent = () => (
          <nav className="p-3 space-y-5">
            {navGroups.map((group) => (
              <div key={group.label}>
                <div className="px-2.5 mb-1.5 text-xs font-bold tracking-wide text-neutral-400">
                  {group.label}
                </div>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={item.onClick}
                        className={`w-full px-3 py-2.5 rounded-xl text-sm font-medium flex items-center justify-between gap-2 transition cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none ${
                          item.active
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon className={`w-4 h-4 shrink-0 ${item.active ? 'text-white' : 'text-neutral-500'}`} />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.dot && (
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" title="มีเวอร์ชันใหม่" />
                        )}
                        {!item.dot && typeof item.badge === 'number' && (
                          <span
                            className={`text-xs font-semibold px-1.5 py-0.5 rounded-md shrink-0 ${
                              item.active
                                ? 'bg-white/20 text-white'
                                : 'bg-neutral-100 text-neutral-600'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        );

        return (
          <div className="flex-1 flex w-full min-h-0">
            {/* Desktop Sidebar */}
            <aside className="hidden lg:block w-60 shrink-0 bg-white border-r border-neutral-200/80 sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto">
              {renderNavContent()}
            </aside>

            {/* Mobile Drawer */}
            {mobileNavOpen && (
              <div className="lg:hidden fixed inset-0 z-40 flex">
                <div
                  className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
                  onClick={() => setMobileNavOpen(false)}
                />
                <aside className="relative w-72 max-w-[85vw] bg-white h-full shadow-2xl overflow-y-auto flex flex-col">
                  <div className="px-4 h-14 border-b border-neutral-200 flex items-center justify-between shrink-0">
                    <span className="text-xs font-bold text-neutral-900">เมนูจัดการเว็บไซต์</span>
                    <button
                      type="button"
                      onClick={() => setMobileNavOpen(false)}
                      className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
                      aria-label="ปิดเมนู"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex-1 overflow-y-auto">
                    {renderNavContent()}
                  </div>
                </aside>
              </div>
            )}

            {/* Main Container */}
            <main className="flex-1 min-w-0 max-w-6xl w-full mx-auto p-3.5 sm:p-6 lg:p-8 pb-24 md:pb-8">
        {/* Google Drive Token / Connection Alert Banner */}
        {driveStatus?.enabled && driveStatus?.needs_reconnect && (
          <div className="mb-4 sm:mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-red-900">
                  การเชื่อมต่อ Google Drive ขาดช่วง (อัปโหลดรูปภาพจะไม่ทำงานชั่วคราว)
                </h3>
                <p className="text-[11px] sm:text-xs text-red-700 mt-0.5 break-all">
                  {driveStatus.error || 'สิทธิ์การเชื่อมต่อหมดอายุ กรุณากดเชื่อมต่อใหม่อีกครั้ง'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {driveStatus.auth_mode !== 'service_account' && (
                <button
                  type="button"
                  onClick={handleReconnectGoogleDrive}
                  disabled={reconnectingDrive}
                  className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                >
                  {reconnectingDrive ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                  <span>เชื่อมต่อ Google Drive ใหม่</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => navigateTo('extensions')}
                className="px-3 py-2 rounded-xl bg-white hover:bg-neutral-50 border border-red-200 text-red-700 text-xs font-semibold transition cursor-pointer"
              >
                ตั้งค่าส่วนเสริม
              </button>
            </div>
          </div>
        )}

        {/* ================= TAB 1: OVERVIEW ================= */}
        {activeTab === 'overview' && (
          <OverviewTab
            loading={loading}
            isAdmin={isAdmin}
            stats={stats}
            posts={posts}
            pages={pages}
            mediaList={mediaList}
            updateInfo={updateInfo}
            dismissUpdateBanner={dismissUpdateBanner}
            setDismissUpdateBanner={setDismissUpdateBanner}
            publishedPostsCount={publishedPostsCount}
            draftPostsCount={draftPostsCount}
            publishedPagesCount={publishedPagesCount}
            draftPagesCount={draftPagesCount}
            latestPostDateText={latestPostDateText}
            navigateTo={navigateTo}
            setActiveTab={setActiveTab}
            onCreatePost={handleOpenCreatePost}
            onEditPost={handleOpenEditPost}
            onCreatePage={handleOpenCreatePage}
            onEditPage={handleOpenEditPage}
          />
        )}

        {/* ================= TAB 2: POSTS MANAGEMENT ================= */}
        {activeTab === 'posts' && (
          <PostsTab
            loading={loading}
            categories={categories}
            postSearch={postSearch}
            setPostSearch={setPostSearch}
            postCategoryFilter={postCategoryFilter}
            setPostCategoryFilter={setPostCategoryFilter}
            postStatusFilter={postStatusFilter}
            setPostStatusFilter={setPostStatusFilter}
            postSortBy={postSortBy}
            setPostSortBy={setPostSortBy}
            selectedPostIds={selectedPostIds}
            setSelectedPostIds={setSelectedPostIds}
            bulkPostLoading={bulkPostLoading}
            filteredPosts={filteredPosts}
            paginatedAdminPosts={paginatedAdminPosts}
            adminPostPage={adminPostPage}
            setAdminPostPage={setAdminPostPage}
            adminPostsPerPage={adminPostsPerPage}
            totalAdminPostPages={totalAdminPostPages}
            toggleSelectPost={toggleSelectPost}
            toggleSelectAllVisiblePosts={toggleSelectAllVisiblePosts}
            handleBulkPostStatus={handleBulkPostStatus}
            handleBulkDeletePosts={handleBulkDeletePosts}
            handleOpenCreatePost={handleOpenCreatePost}
            handleOpenEditPost={handleOpenEditPost}
            handleDeletePost={handleDeletePost}
            setCategoryModalOpen={setCategoryModalOpen}
          />
        )}

        {/* ================= TAB 3: PAGES MANAGEMENT ================= */}
        {activeTab === 'pages' && (
          <PagesTab
            loading={loading}
            pages={pages}
            getMenuParentLabel={getMenuParentLabel}
            onCreatePage={handleOpenCreatePage}
            onEditPage={handleOpenEditPage}
            onDeletePage={handleDeletePage}
          />
        )}

        {/* ================= TAB 4: MEDIA LIBRARY ================= */}
        {activeTab === 'media' && (
          <MediaTab
            loading={loading}
            mediaList={mediaList}
            uploadFile={uploadFile}
            setUploadFile={setUploadFile}
            uploadAlt={uploadAlt}
            setUploadAlt={setUploadAlt}
            uploading={uploading}
            copiedMediaId={copiedMediaId}
            onUploadMedia={handleUploadMedia}
            onCopyToClipboard={copyToClipboard}
            onDeleteMedia={handleDeleteMedia}
            onOpenExtensions={() => setActiveTab('extensions')}
          />
        )}

        {/* ================= TAB 5: HOMEPAGE CUSTOMIZER ================= */}
        {activeTab === 'customizer' && (
          <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs max-w-3xl w-full">
            <h3 className="text-sm font-bold text-neutral-900 mb-1">ปรับแต่งหน้าแรกเว็บไซต์</h3>
            <p className="text-xs text-neutral-500 mb-5 sm:mb-6">แก้ไขหัวข้อหลัก ข้อความแนะนำ ปุ่มทางลัด และเลือกเปิด/ปิดแต่ละส่วนของหน้าแรก</p>

            {homepageConfig ? (
              <form onSubmit={handleSaveHomepageConfig} className="space-y-4 sm:space-y-5 text-xs">
                {/* Hero Settings */}
                <div className="p-3.5 sm:p-4 rounded-xl bg-neutral-50 border border-neutral-200/80 space-y-3">
                  <h4 className="font-bold text-neutral-800 text-xs">ส่วนแบนเนอร์หลักด้านบน</h4>
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">ข้อความป้ายสั้นๆ ด้านบนหัวข้อ</label>
                    <input
                      type="text"
                      value={homepageConfig.hero?.badge || ''}
                      onChange={(e) =>
                        setHomepageConfigState({
                          ...homepageConfig,
                          hero: { ...homepageConfig.hero, badge: e.target.value }
                        })
                      }
                      className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-xs focus:border-emerald-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">หัวข้อหลัก</label>
                    <input
                      type="text"
                      value={homepageConfig.hero?.heading || ''}
                      onChange={(e) =>
                        setHomepageConfigState({
                          ...homepageConfig,
                          hero: { ...homepageConfig.hero, heading: e.target.value }
                        })
                      }
                      className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-xs focus:border-emerald-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">คำขวัญ / คำบรรยายใต้หัวข้อ</label>
                    <textarea
                      rows="3"
                      value={homepageConfig.hero?.subheading || ''}
                      onChange={(e) =>
                        setHomepageConfigState({
                          ...homepageConfig,
                          hero: { ...homepageConfig.hero, subheading: e.target.value }
                        })
                      }
                      className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-xs focus:border-emerald-500 outline-none"
                    />
                  </div>

                  {/* Hero CTA Buttons */}
                  <div className="pt-2 border-t border-neutral-200/70 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-neutral-700 mb-1">ข้อความปุ่มหลัก</label>
                      <input
                        type="text"
                        placeholder="เข้าสู่ระบบ E-Service"
                        value={homepageConfig.hero?.primary_cta || ''}
                        onChange={(e) =>
                          setHomepageConfigState({
                            ...homepageConfig,
                            hero: { ...homepageConfig.hero, primary_cta: e.target.value }
                          })
                        }
                        className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-xs focus:border-emerald-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-neutral-700 mb-1">ลิงก์ปุ่มหลัก (เช่น eservice, #docs-section, https://...)</label>
                      <input
                        type="text"
                        placeholder="eservice"
                        value={homepageConfig.hero?.primary_url || ''}
                        onChange={(e) =>
                          setHomepageConfigState({
                            ...homepageConfig,
                            hero: { ...homepageConfig.hero, primary_url: e.target.value }
                          })
                        }
                        className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-xs focus:border-emerald-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-neutral-700 mb-1">ข้อความปุ่มรอง</label>
                      <input
                        type="text"
                        placeholder="ข่าวและประกาศล่าสุด"
                        value={homepageConfig.hero?.secondary_cta || ''}
                        onChange={(e) =>
                          setHomepageConfigState({
                            ...homepageConfig,
                            hero: { ...homepageConfig.hero, secondary_cta: e.target.value }
                          })
                        }
                        className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-xs focus:border-emerald-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-neutral-700 mb-1">ลิงก์ปุ่มรอง (เช่น #news-section, news, https://...)</label>
                      <input
                        type="text"
                        placeholder="#news-section"
                        value={homepageConfig.hero?.secondary_url || ''}
                        onChange={(e) =>
                          setHomepageConfigState({
                            ...homepageConfig,
                            hero: { ...homepageConfig.hero, secondary_url: e.target.value }
                          })
                        }
                        className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-xs focus:border-emerald-500 outline-none"
                      />
                    </div>
                  </div>

                  {/* Hero Education Effects & Floating Chips */}
                  <div className="pt-3 border-t border-neutral-200/70 space-y-2.5">
                    <label className="flex items-center gap-2.5 cursor-pointer py-0.5">
                      <input
                        type="checkbox"
                        checked={homepageConfig.hero?.show_edu_effects !== false}
                        onChange={(e) =>
                          setHomepageConfigState({
                            ...homepageConfig,
                            hero: { ...homepageConfig.hero, show_edu_effects: e.target.checked }
                          })
                        }
                        className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                      />
                      <span className="text-neutral-700 font-medium">แสดงเอฟเฟกต์สูตรและไอคอนการเรียนรู้ในพื้นหลัง Hero</span>
                    </label>
                    <label className="flex items-center gap-2.5 cursor-pointer py-0.5">
                      <input
                        type="checkbox"
                        checked={homepageConfig.hero?.show_chips !== false}
                        onChange={(e) =>
                          setHomepageConfigState({
                            ...homepageConfig,
                            hero: { ...homepageConfig.hero, show_chips: e.target.checked }
                          })
                        }
                        className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                      />
                      <span className="text-neutral-700 font-medium">แสดงป้ายข้อความลอยรอบภาพด้านบน</span>
                    </label>

                    {homepageConfig.hero?.show_chips !== false && (() => {
                      const defaultChips = [
                        { emoji: '🏫', label: siteSettings?.school_short_name || 'สถานศึกษาคุณภาพ', color: 'emerald' },
                        { emoji: '📚', label: 'Active Learning', color: 'amber' },
                        { emoji: '🔬', label: 'STEM & นวัตกรรม', color: 'violet' },
                        { emoji: '💻', label: 'ห้องเรียนดิจิทัล', color: 'rose' },
                        { emoji: '🎓', label: 'ทักษะศตวรรษที่ 21', color: 'emerald' },
                        { emoji: '🌿', label: siteSettings?.school_campus_label || 'พื้นที่แห่งการเรียนรู้', color: 'sky' },
                      ];
                      const currentChips = Array.isArray(homepageConfig.hero?.chips) && homepageConfig.hero.chips.length > 0
                        ? homepageConfig.hero.chips
                        : defaultChips;
                      const updateChip = (idx, patch) => {
                        const next = Array.from({ length: 6 }, (_, i) => ({
                          ...(currentChips[i] || defaultChips[i]),
                        }));
                        next[idx] = { ...next[idx], ...patch };
                        setHomepageConfigState({
                          ...homepageConfig,
                          hero: { ...homepageConfig.hero, chips: next }
                        });
                      };
                      return (
                        <div className="pt-2 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-neutral-600">
                              ปรับแต่งป้ายลอย (สูงสุด 6 ป้าย — 3 ซ้าย / 3 ขวา)
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setHomepageConfigState({
                                  ...homepageConfig,
                                  hero: { ...homepageConfig.hero, chips: [] }
                                })
                              }
                              className="text-[11px] text-emerald-700 hover:underline font-medium cursor-pointer"
                            >
                              รีเซ็ตค่าเริ่มต้น
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {Array.from({ length: 6 }, (_, idx) => {
                              const chip = currentChips[idx] || defaultChips[idx];
                              return (
                                <div key={idx} className="flex items-center gap-1.5 bg-white p-1.5 rounded-xl border border-neutral-200">
                                  <input
                                    type="text"
                                    value={chip.emoji || ''}
                                    onChange={(e) => updateChip(idx, { emoji: e.target.value })}
                                    className="w-9 py-1.5 px-1 text-center rounded-lg border border-neutral-200 text-xs outline-none focus:border-emerald-500"
                                    placeholder="🏫"
                                    aria-label={`Emoji ป้าย ${idx + 1}`}
                                  />
                                  <input
                                    type="text"
                                    value={chip.label || ''}
                                    onChange={(e) => updateChip(idx, { label: e.target.value })}
                                    className="flex-1 min-w-0 py-1.5 px-2 rounded-lg border border-neutral-200 text-xs outline-none focus:border-emerald-500"
                                    placeholder={`ป้ายที่ ${idx + 1}`}
                                  />
                                  <select
                                    value={chip.color || 'emerald'}
                                    onChange={(e) => updateChip(idx, { color: e.target.value })}
                                    className="py-1.5 px-1.5 rounded-lg border border-neutral-200 text-[11px] bg-neutral-50 outline-none focus:border-emerald-500 cursor-pointer"
                                    aria-label={`สีป้าย ${idx + 1}`}
                                  >
                                    <option value="emerald">เขียว</option>
                                    <option value="amber">ส้ม</option>
                                    <option value="violet">ม่วง</option>
                                    <option value="rose">ชมพู</option>
                                    <option value="sky">ฟ้า</option>
                                  </select>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* Announcement Ticker */}
                <div className="p-3.5 sm:p-4 rounded-xl bg-neutral-50 border border-neutral-200/80 space-y-3">
                  <h4 className="font-bold text-neutral-800 text-xs">แถบประกาศด่วน</h4>
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">ข้อความประกาศวิ่ง</label>
                    <input
                      type="text"
                      value={homepageConfig.announcement || ''}
                      onChange={(e) =>
                        setHomepageConfigState({
                          ...homepageConfig,
                          announcement: e.target.value
                        })
                      }
                      className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-xs focus:border-emerald-500 outline-none"
                    />
                  </div>
                </div>

                {/* Section Visibility Toggles */}
                <div className="p-3.5 sm:p-4 rounded-xl bg-neutral-50 border border-neutral-200/80 space-y-2.5">
                  <h4 className="font-bold text-neutral-800 text-xs mb-2">เปิด/ปิด ส่วนประกอบหน้าแรก</h4>
                  {[
                    { key: 'show_ticker', label: 'แสดงแถบประกาศด่วน (Announcement Ticker)' },
                    { key: 'show_slider', label: 'แสดงแบนเนอร์สไลด์ภาพกิจกรรม (Hero Slider)' },
                    { key: 'show_eservices', label: 'แสดงระบบบริการออนไลน์ (E-Services Portal)' },
                    { key: 'show_recent_news', label: 'แสดงข่าวสารและกิจกรรมล่าสุด (Recent News)' },
                    { key: 'show_documents', label: 'แสดงโซนเอกสารและประกาศ / คำสั่งราชการ (Documents & Orders)', defaultTrue: true },
                    { key: 'show_pride', label: 'แสดงโซนผลงานและความภาคภูมิใจ (Pride & Awards)', defaultTrue: true },
                    { key: 'show_gallery', label: 'แสดงโซนภาพกิจกรรม (Activity Gallery)', defaultTrue: true },
                    { key: 'show_learning_areas', label: 'แสดงทางลัด 8 กลุ่มสาระการเรียนรู้ (Learning Areas)', defaultTrue: true },
                    { key: 'show_director', label: 'แสดงส่วนแนะนำผู้บริหารหน้าแรก (Director Showcase)', defaultTrue: true },
                    { key: 'show_campus_explorer', label: 'แสดงแผนที่สำรวจพื้นที่โรงเรียน (Campus Explorer)', defaultTrue: false },
                    { key: 'show_trending', label: 'แสดงข่าวยอดนิยม (Trending News)' }
                  ].map((item) => (
                    <label key={item.key} className="flex items-center gap-2.5 cursor-pointer py-0.5">
                      <input
                        type="checkbox"
                        checked={item.defaultTrue ? homepageConfig[item.key] !== false : !!homepageConfig[item.key]}
                        onChange={(e) =>
                          setHomepageConfigState({
                            ...homepageConfig,
                            [item.key]: e.target.checked
                          })
                        }
                        className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                      />
                      <span className="text-neutral-700 font-medium">{item.label}</span>
                    </label>
                  ))}
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={savingHomepage}
                    className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    <span>{savingHomepage ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่าหน้าแรก'}</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="text-center py-10 text-xs text-neutral-400">กำลังโหลดการตั้งค่า...</div>
            )}
          </div>
        )}

        {/* ================= TAB 5: USERS MANAGEMENT ================= */}
        {activeTab === 'users' && (
          <UsersTab
            loading={loading}
            users={users}
            currentUser={currentUser}
            onCreateUser={handleOpenCreateUser}
            onEditUser={handleOpenEditUser}
            onDeleteUser={handleDeleteUser}
          />
        )}

        {/* ================= TAB 6: AI AGENT API KEYS ================= */}
        {activeTab === 'agent_keys' && (
          <AgentKeysTab
            loading={loading}
            agentKeys={agentKeys}
            copiedKey={copiedKey}
            onCopyToClipboard={copyToClipboard}
            onCreateKey={handleOpenCreateKey}
            onEditKey={handleOpenEditKey}
            onToggleKey={handleToggleAgentKey}
            onDeleteKey={handleDeleteAgentKey}
          />
        )}

        {/* ================= TAB: SCHOOL DATA (E-SERVICES, PERSONNEL, PROFILE) ================= */}
        {activeTab === 'school_data' && (
          <AdminSchoolDataTab
            siteSettings={siteSettings}
            initialSection={schoolDataSection}
            onSectionChange={(sec) => navigateTo('school_data', sec)}
            dataVersion={dataVersion}
            onSavePatch={handleSaveSettingsPatch}
            saving={savingSettings}
            token={token}
            mediaList={mediaList}
            onMediaUploaded={handleMediaUploadedFromField}
            showNotification={showNotification}
            onOpenIdentitySettings={() => navigateTo('settings', 'identity')}
          />
        )}

        {/* ================= TAB: EXTENSIONS & STORAGE PLUGINS ================= */}
        {activeTab === 'extensions' && (
          <AdminExtensions token={token} showNotification={showNotification} />
        )}

        {/* ================= TAB 7: SETTINGS (SPLIT INTO FOCUSED SECTIONS) ================= */}
        {activeTab === 'settings' && (() => {
          const settingsTabs = [
            { id: 'identity', label: 'ข้อมูลพื้นฐาน & ติดต่อ', icon: Phone },
            { id: 'theme', label: 'สีและธีม', icon: Palette },
            ...(isAdmin
              ? [
                  { id: 'seo', label: 'การค้นหาและแชร์', icon: Globe },
                  { id: 'backup', label: 'สำรองข้อมูล', icon: Database },
                  { id: 'update', label: 'อัปเดตระบบ', icon: RefreshCw },
                ]
              : []),
            { id: 'account', label: 'เปลี่ยนรหัสผ่าน', icon: KeyRound },
          ];

          const effectiveSection =
            !isAdmin && ['seo', 'backup', 'update'].includes(settingsSection)
              ? 'identity'
              : settingsSection;

          return (
            <div className="space-y-4 sm:space-y-5 max-w-4xl">
              {/* Sub-tab Strip */}
              <div className="bg-white rounded-2xl p-2 border border-neutral-200/80 shadow-xs flex flex-wrap gap-1.5">
                {settingsTabs.map((tab) => {
                  const Icon = tab.icon;
                  const active = effectiveSection === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSettingsSection(tab.id)}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                        active
                          ? 'bg-neutral-900 text-white shadow-xs'
                          : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Section: Identity & Contact */}
              {effectiveSection === 'identity' && (
                <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs">
                  <h3 className="text-sm sm:text-base font-bold text-neutral-900 mb-1">ข้อมูลพื้นฐานและการติดต่อโรงเรียน</h3>
                  <p className="text-xs text-neutral-500 mb-5">ชื่อโรงเรียน สังกัด โลโก้ ที่อยู่ และช่องทางติดต่อที่แสดงบนหน้าเว็บไซต์</p>

                  {siteSettings ? (
                    <form onSubmit={handleSaveSiteSettings} className="space-y-5 text-xs">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="block font-semibold text-neutral-700 mb-1">ชื่อโรงเรียน (ภาษาไทย)</label>
                          <input
                            type="text"
                            value={siteSettings.school_name || ''}
                            onChange={(e) => setSiteSettingsState({ ...siteSettings, school_name: e.target.value })}
                            className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                          />
                        </div>

                        <div>
                          <label className="block font-semibold text-neutral-700 mb-1">ชื่อโรงเรียน (ภาษาอังกฤษ)</label>
                          <input
                            type="text"
                            value={siteSettings.school_name_en || ''}
                            onChange={(e) => setSiteSettingsState({ ...siteSettings, school_name_en: e.target.value })}
                            className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                          />
                        </div>

                        <div>
                          <label className="block font-semibold text-neutral-700 mb-1">อักษรย่อโรงเรียน (ไม่บังคับ)</label>
                          <input
                            type="text"
                            value={siteSettings.school_short_name || ''}
                            placeholder="เช่น ส.ก., ร.ร.ต."
                            onChange={(e) => setSiteSettingsState({ ...siteSettings, school_short_name: e.target.value })}
                            className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                          />
                        </div>

                        <div>
                          <label className="block font-semibold text-neutral-700 mb-1">สังกัดแบบสั้น (แถบเมนูด้านบน)</label>
                          <input
                            type="text"
                            value={siteSettings.school_subtitle_short || ''}
                            placeholder="เช่น สพม. / สพป. / อำเภอ"
                            onChange={(e) => setSiteSettingsState({ ...siteSettings, school_subtitle_short: e.target.value })}
                            className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block font-semibold text-neutral-700 mb-1">สังกัด / หน่วยงานต้นสังกัด</label>
                        <input
                          type="text"
                          value={siteSettings.school_subtitle || ''}
                          onChange={(e) => setSiteSettingsState({ ...siteSettings, school_subtitle: e.target.value })}
                          className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-neutral-700 mb-1">คำขวัญโรงเรียน</label>
                        <input
                          type="text"
                          value={siteSettings.school_motto || ''}
                          onChange={(e) => setSiteSettingsState({ ...siteSettings, school_motto: e.target.value })}
                          className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-neutral-700 mb-1">วิสัยทัศน์โรงเรียน</label>
                        <textarea
                          rows={2}
                          value={siteSettings.school_vision || ''}
                          onChange={(e) => setSiteSettingsState({ ...siteSettings, school_vision: e.target.value })}
                          className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none resize-none"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                        <AdminImagePickerField
                          label="โลโก้โรงเรียน"
                          value={siteSettings.logo_url || ''}
                          onChange={(url) => setSiteSettingsState({ ...siteSettings, logo_url: url })}
                          token={token}
                          mediaList={mediaList}
                          onMediaUploaded={handleMediaUploadedFromField}
                          showNotification={showNotification}
                        />

                        <AdminImagePickerField
                          label="ไอคอนหน้าเว็บ (แสดงบนแท็บเบราว์เซอร์)"
                          value={siteSettings.favicon_url || ''}
                          onChange={(url) => setSiteSettingsState({ ...siteSettings, favicon_url: url })}
                          token={token}
                          mediaList={mediaList}
                          onMediaUploaded={handleMediaUploadedFromField}
                          showNotification={showNotification}
                        />
                      </div>

                      {/* Contact & Location */}
                      <div className="pt-4 border-t border-neutral-200/80 space-y-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h4 className="text-xs font-bold text-neutral-900 flex items-center gap-1.5">
                              <Phone className="w-3.5 h-3.5 text-emerald-600" />
                              <span>ข้อมูลการติดต่อและที่ตั้งโรงเรียน</span>
                            </h4>
                            <p className="text-[11px] text-neutral-500 mt-0.5">
                              แสดงในหน้าติดต่อเรา ส่วนท้ายเว็บไซต์ และแผนที่นำทาง
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => navigateTo('school_data', 'map')}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-semibold transition cursor-pointer shrink-0"
                          >
                            จัดการแผนที่โรงเรียน 3D →
                          </button>
                        </div>

                        <div>
                          <label className="block font-semibold text-neutral-700 mb-1">ที่อยู่สถานศึกษา</label>
                          <textarea
                            rows={2}
                            value={siteSettings.school_address || ''}
                            placeholder="เลขที่ ... ตำบล ... อำเภอ ... จังหวัด ..."
                            onChange={(e) => setSiteSettingsState({ ...siteSettings, school_address: e.target.value })}
                            className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none resize-none"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block font-semibold text-neutral-700 mb-1">หมายเหตุที่อยู่ (ไม่บังคับ)</label>
                            <input
                              type="text"
                              value={siteSettings.school_address_note || ''}
                              onChange={(e) => setSiteSettingsState({ ...siteSettings, school_address_note: e.target.value })}
                              className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-neutral-700 mb-1">ขนาดพื้นที่โรงเรียน (ไม่บังคับ)</label>
                            <input
                              type="text"
                              value={siteSettings.school_campus_label || ''}
                              placeholder="เช่น พื้นที่ 32 ไร่"
                              onChange={(e) => setSiteSettingsState({ ...siteSettings, school_campus_label: e.target.value })}
                              className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block font-semibold text-neutral-700 mb-1">หมายเลขโทรศัพท์</label>
                            <input
                              type="text"
                              value={siteSettings.school_phone || ''}
                              placeholder="0-xxxx-xxxx"
                              onChange={(e) => setSiteSettingsState({ ...siteSettings, school_phone: e.target.value })}
                              className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-neutral-700 mb-1">อีเมลติดต่อ</label>
                            <input
                              type="email"
                              value={siteSettings.school_email || ''}
                              placeholder="contact@myschool.ac.th"
                              onChange={(e) => setSiteSettingsState({ ...siteSettings, school_email: e.target.value })}
                              className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block font-semibold text-neutral-700 mb-1">เว็บไซต์ทางการ</label>
                            <input
                              type="text"
                              value={siteSettings.school_website || ''}
                              placeholder="https://www.myschool.ac.th"
                              onChange={(e) => setSiteSettingsState({ ...siteSettings, school_website: e.target.value })}
                              className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-neutral-700 mb-1">เวลาทำการ</label>
                            <input
                              type="text"
                              value={siteSettings.school_office_hours || ''}
                              placeholder="จันทร์ – ศุกร์: 08:30 – 16:30 น."
                              onChange={(e) => setSiteSettingsState({ ...siteSettings, school_office_hours: e.target.value })}
                              className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block font-semibold text-neutral-700 mb-1">คำค้นหาสำหรับ Google Maps</label>
                          <input
                            type="text"
                            value={siteSettings.school_map_query || ''}
                            placeholder="เช่น ชื่อโรงเรียน อำเภอ จังหวัด"
                            onChange={(e) => setSiteSettingsState({ ...siteSettings, school_map_query: e.target.value })}
                            className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                          />
                        </div>

                        <div>
                          <label className="block font-semibold text-neutral-700 mb-1">รายละเอียดเส้นทางการเดินทาง</label>
                          <textarea
                            rows={2}
                            value={siteSettings.school_directions || ''}
                            onChange={(e) => setSiteSettingsState({ ...siteSettings, school_directions: e.target.value })}
                            className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none resize-none"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end pt-2 border-t border-neutral-100">
                        <button
                          type="submit"
                          disabled={savingSettings}
                          className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition shadow-sm cursor-pointer disabled:opacity-50"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>{savingSettings ? 'กำลังบันทึก...' : 'บันทึกข้อมูลโรงเรียน'}</span>
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="text-center py-8 text-xs text-neutral-400">กำลังโหลด...</div>
                  )}
                </div>
              )}

              {/* Section: School Color Theme */}
              {effectiveSection === 'theme' && (
                <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs">
                  <h3 className="text-sm sm:text-base font-bold text-neutral-900 mb-1 flex items-center gap-2">
                    <Palette className="w-4 h-4 text-emerald-600" />
                    <span>สีประจำโรงเรียน & ธีมเว็บไซต์</span>
                  </h3>
                  <p className="text-xs text-neutral-500 mb-5">
                    คลิกเลือกชุดสีเพื่อดูตัวอย่างทันที แล้วกด “บันทึกสีและธีม” เพื่อใช้งานกับผู้เข้าชมทุกคน
                  </p>

                  {siteSettings ? (
                    <form onSubmit={handleSaveSiteSettings} className="space-y-4 text-xs">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {THEME_PRESETS.map((preset) => {
                          const active = (siteSettings.theme_preset || 'emerald') === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => {
                                setSiteSettingsState({
                                  ...siteSettings,
                                  theme_preset: preset.id,
                                  theme_primary_color: preset.primaryHex,
                                  theme_secondary_color: preset.secondaryHex,
                                });
                                applySchoolTheme(
                                  {
                                    preset: preset.id,
                                    primaryColor: preset.primaryHex,
                                    secondaryColor: preset.secondaryHex,
                                  },
                                  { persist: false }
                                );
                              }}
                              className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-center gap-2.5 ${
                                active
                                  ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/20'
                                  : 'border-neutral-200 bg-neutral-50 hover:bg-white'
                              }`}
                            >
                              <span
                                className="w-6 h-6 rounded-full shrink-0 border border-black/10"
                                style={{
                                  background: `linear-gradient(135deg, ${preset.swatch} 50%, ${preset.secondarySwatch} 50%)`,
                                }}
                              />
                              <span className="text-[11px] font-semibold text-neutral-800 leading-tight truncate">
                                {preset.name.split(' (')[0]}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200/80 space-y-3">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="theme_preset_custom"
                            checked={siteSettings.theme_preset === 'custom'}
                            onChange={() => {
                              const p = siteSettings.theme_primary_color || '#059669';
                              const s = siteSettings.theme_secondary_color || '#0D9488';
                              setSiteSettingsState({ ...siteSettings, theme_preset: 'custom' });
                              applySchoolTheme({ preset: 'custom', primaryColor: p, secondaryColor: s }, { persist: false });
                            }}
                          />
                          <span className="font-semibold text-neutral-700">เลือกสีประจำโรงเรียนเอง</span>
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <span className="text-[11px] text-neutral-500">สีหลัก</span>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                value={/^#[0-9a-fA-F]{6}$/.test(siteSettings.theme_primary_color || '') ? siteSettings.theme_primary_color : '#059669'}
                                onChange={(e) => {
                                  const val = e.target.value.toUpperCase();
                                  const sec = siteSettings.theme_secondary_color || val;
                                  setSiteSettingsState({
                                    ...siteSettings,
                                    theme_preset: 'custom',
                                    theme_primary_color: val,
                                  });
                                  applySchoolTheme({ preset: 'custom', primaryColor: val, secondaryColor: sec }, { persist: false });
                                }}
                                className="w-10 h-9 rounded-lg border border-neutral-200 cursor-pointer bg-white"
                              />
                              <input
                                type="text"
                                value={siteSettings.theme_primary_color || '#059669'}
                                placeholder="#059669"
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setSiteSettingsState({
                                    ...siteSettings,
                                    theme_preset: 'custom',
                                    theme_primary_color: val,
                                  });
                                  if (/^#[0-9a-fA-F]{6}$/.test(val.trim())) {
                                    applySchoolTheme(
                                      {
                                        preset: 'custom',
                                        primaryColor: val.trim(),
                                        secondaryColor: siteSettings.theme_secondary_color || val.trim(),
                                      },
                                      { persist: false }
                                    );
                                  }
                                }}
                                className="flex-1 py-2 px-2.5 bg-white rounded-lg border border-neutral-200 text-xs font-mono outline-none focus:border-emerald-500"
                              />
                            </div>
                          </div>
                          <div className="space-y-1">
                            <span className="text-[11px] text-neutral-500">สีรอง</span>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                value={/^#[0-9a-fA-F]{6}$/.test(siteSettings.theme_secondary_color || '') ? siteSettings.theme_secondary_color : '#0D9488'}
                                onChange={(e) => {
                                  const val = e.target.value.toUpperCase();
                                  const pri = siteSettings.theme_primary_color || val;
                                  setSiteSettingsState({
                                    ...siteSettings,
                                    theme_preset: 'custom',
                                    theme_secondary_color: val,
                                  });
                                  applySchoolTheme({ preset: 'custom', primaryColor: pri, secondaryColor: val }, { persist: false });
                                }}
                                className="w-10 h-9 rounded-lg border border-neutral-200 cursor-pointer bg-white"
                              />
                              <input
                                type="text"
                                value={siteSettings.theme_secondary_color || '#0D9488'}
                                placeholder="#0D9488"
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setSiteSettingsState({
                                    ...siteSettings,
                                    theme_preset: 'custom',
                                    theme_secondary_color: val,
                                  });
                                  if (/^#[0-9a-fA-F]{6}$/.test(val.trim())) {
                                    applySchoolTheme(
                                      {
                                        preset: 'custom',
                                        primaryColor: siteSettings.theme_primary_color || val.trim(),
                                        secondaryColor: val.trim(),
                                      },
                                      { persist: false }
                                    );
                                  }
                                }}
                                className="flex-1 py-2 px-2.5 bg-white rounded-lg border border-neutral-200 text-xs font-mono outline-none focus:border-emerald-500"
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-end pt-2 border-t border-neutral-100">
                        <button
                          type="submit"
                          disabled={savingSettings}
                          className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition shadow-sm cursor-pointer disabled:opacity-50"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>{savingSettings ? 'กำลังบันทึก...' : 'บันทึกสีและธีม'}</span>
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="text-center py-8 text-xs text-neutral-400">กำลังโหลด...</div>
                  )}
                </div>
              )}

              {/* Section: SEO & Social Sharing (Admin Only) */}
              {effectiveSection === 'seo' && isAdmin && (
                <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs">
                  <h3 className="text-sm sm:text-base font-bold text-neutral-900 mb-1 flex items-center gap-2">
                    <Globe className="w-4 h-4 text-emerald-600" />
                    <span>การค้นหาบน Google และการแชร์บนโซเชียล</span>
                  </h3>
                  <p className="text-xs text-neutral-500 mb-5">
                    ปรับแต่งข้อความและรูปตัวอย่างที่จะแสดงเมื่อค้นหาใน Google หรือแชร์ลิงก์ผ่าน Facebook, LINE
                  </p>

                  {siteSettings ? (
                    <form onSubmit={handleSaveSiteSettings} className="space-y-4 text-xs">
                      <div>
                        <label className="block font-semibold text-neutral-700 mb-1">ชื่อเว็บไซต์ที่แสดงบน Google และโซเชียล</label>
                        <input
                          type="text"
                          value={siteSettings.seo_title || ''}
                          placeholder="เช่น โรงเรียนตัวอย่าง – เว็บไซต์สถานศึกษา"
                          onChange={(e) => setSiteSettingsState({ ...siteSettings, seo_title: e.target.value })}
                          className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-neutral-700 mb-1">คำอธิบายเว็บไซต์แบบย่อ</label>
                        <textarea
                          rows={2}
                          value={siteSettings.seo_description || ''}
                          placeholder="คำอธิบายสั้นๆ แนะนำโรงเรียน จะแสดงใต้ชื่อเว็บในหน้าค้นหา Google"
                          onChange={(e) => setSiteSettingsState({ ...siteSettings, seo_description: e.target.value })}
                          className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none resize-none"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-neutral-700 mb-1">คำค้นหาหลัก (คั่นด้วยเครื่องหมายจุลภาค)</label>
                        <input
                          type="text"
                          value={siteSettings.seo_keywords || ''}
                          placeholder="เช่น โรงเรียน, ข่าวสารการศึกษา, รับสมัครนักเรียน"
                          onChange={(e) => setSiteSettingsState({ ...siteSettings, seo_keywords: e.target.value })}
                          className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                        />
                      </div>

                      <AdminImagePickerField
                        label="ภาพตัวอย่างเริ่มต้นเมื่อแชร์ลิงก์"
                        value={siteSettings.og_default_image || ''}
                        onChange={(url) => setSiteSettingsState({ ...siteSettings, og_default_image: url })}
                        placeholder="/images/placeholder-news.svg"
                        previewShape="banner"
                        token={token}
                        mediaList={mediaList}
                        onMediaUploaded={handleMediaUploadedFromField}
                        showNotification={showNotification}
                      />

                      <div>
                        <label className="block font-semibold text-neutral-700 mb-1">รหัสยืนยันเว็บไซต์สำหรับ Google (ถ้ามี)</label>
                        <input
                          type="text"
                          value={siteSettings.google_site_verification || ''}
                          placeholder="วางรหัสยืนยันจาก Google Search Console"
                          onChange={(e) => setSiteSettingsState({ ...siteSettings, google_site_verification: e.target.value })}
                          className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                        />
                      </div>

                      <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-600">
                        <span className="font-medium text-neutral-700">ลิงก์สำหรับระบบค้นหา (Google):</span>
                        <div className="flex items-center gap-3">
                          <a
                            href="/sitemap.xml"
                            target="_blank"
                            rel="noreferrer"
                            className="text-emerald-700 hover:text-emerald-800 underline inline-flex items-center gap-1 font-semibold"
                          >
                            <FileText className="w-3 h-3" />
                            <span>แผนผังเว็บ (sitemap.xml)</span>
                          </a>
                          <a
                            href="/robots.txt"
                            target="_blank"
                            rel="noreferrer"
                            className="text-emerald-700 hover:text-emerald-800 underline inline-flex items-center gap-1 font-semibold"
                          >
                            <FileText className="w-3 h-3" />
                            <span>สิทธิ์การเข้าเก็บข้อมูล (robots.txt)</span>
                          </a>
                        </div>
                      </div>

                      <div className="flex justify-end pt-2 border-t border-neutral-100">
                        <button
                          type="submit"
                          disabled={savingSettings}
                          className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition shadow-sm cursor-pointer disabled:opacity-50"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>{savingSettings ? 'กำลังบันทึก...' : 'บันทึกการค้นหาและแชร์'}</span>
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="text-center py-8 text-xs text-neutral-400">กำลังโหลด...</div>
                  )}
                </div>
              )}

              {/* Section: Backup & Restore (Admin Only) */}
              {effectiveSection === 'backup' && isAdmin && (
                <AdminBackupCard
                  token={token}
                  showNotification={showNotification}
                  onBackupImported={(saved) => {
                    if (saved) {
                      setSiteSettingsState(saved);
                      onSiteSettingsUpdated?.(saved);
                    }
                    loadAllData();
                  }}
                />
              )}

              {/* Section: System Update (Admin Only) */}
              {effectiveSection === 'update' && isAdmin && (
                <AdminUpdateCard
                  token={token}
                  showNotification={showNotification}
                  updateInfo={updateInfo}
                  onUpdateInfoChange={setUpdateInfo}
                />
              )}

              {/* Section: My Account / Change Password */}
              {effectiveSection === 'account' && (
                <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs max-w-xl">
                  <div className="flex items-center gap-2 mb-1">
                    <Key className="w-4 h-4 text-emerald-600" />
                    <h3 className="text-sm sm:text-base font-bold text-neutral-900">
                      เปลี่ยนรหัสผ่านของฉัน
                    </h3>
                  </div>
                  <p className="text-xs text-neutral-500 mb-5">
                    บัญชี: <span className="font-semibold text-neutral-700">{currentUser?.name || currentUser?.username || 'ผู้ดูแลระบบ'}</span> — เพื่อความปลอดภัย แนะนำให้เปลี่ยนรหัสผ่านเป็นประจำ
                  </p>

                  <form onSubmit={handleChangePassword} className="space-y-3.5 text-xs">
                    <div>
                      <label className="block font-semibold text-neutral-700 mb-1">รหัสผ่านปัจจุบัน</label>
                      <input
                        type="password"
                        value={oldPassword}
                        onChange={(e) => setOldPassword(e.target.value)}
                        placeholder="กรอกรหัสผ่านปัจจุบัน..."
                        className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-neutral-700 mb-1">รหัสผ่านใหม่ (อย่างน้อย 4 ตัวอักษร)</label>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="กรอกรหัสผ่านใหม่..."
                        className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-neutral-700 mb-1">ยืนยันรหัสผ่านใหม่</label>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="กรอกรหัสผ่านใหม่อีกครั้ง..."
                        className="w-full py-2 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                      />
                    </div>

                    <div className="flex justify-end pt-2 border-t border-neutral-100">
                      <button
                        type="submit"
                        disabled={passwordLoading}
                        className="w-full sm:w-auto px-5 py-2.5 bg-neutral-900 hover:bg-neutral-800 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition shadow-sm cursor-pointer disabled:opacity-50"
                      >
                        <Key className="w-3.5 h-3.5" />
                        <span>{passwordLoading ? 'กำลังเปลี่ยนรหัสผ่าน...' : 'บันทึกรหัสผ่านใหม่'}</span>
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          );
        })()}
            </main>
          </div>
        );
      })()}

      {/* ================= CATEGORY MANAGEMENT MODAL ================= */}
      <CategoryModal
        categoryModalOpen={categoryModalOpen}
        setCategoryModalOpen={setCategoryModalOpen}
        categories={categories}
        loading={loading}
        categoryLoading={categoryLoading}
        newCategoryName={newCategoryName}
        setNewCategoryName={setNewCategoryName}
        editingCategoryId={editingCategoryId}
        setEditingCategoryId={setEditingCategoryId}
        editingCategoryName={editingCategoryName}
        setEditingCategoryName={setEditingCategoryName}
        handleCreateCategory={handleCreateCategory}
        handleUpdateCategory={handleUpdateCategory}
        handleDeleteCategory={handleDeleteCategory}
      />

      {/* ================= POST EDITOR (FULL-SCREEN) ================= */}
      <PostEditorModal
        postModalOpen={postModalOpen}
        closePostModalSafely={closePostModalSafely}
        editingPost={editingPost}
        submittingPost={submittingPost}
        handleSavePost={handleSavePost}
        postFormData={postFormData}
        setPostFormData={setPostFormData}
        categories={categories}
        showPostAdvanced={showPostAdvanced}
        setShowPostAdvanced={setShowPostAdvanced}
        siteSettings={siteSettings}
        token={token}
        mediaList={mediaList}
        handleMediaUploadedFromField={handleMediaUploadedFromField}
        showNotification={showNotification}
        editorLinkTargets={editorLinkTargets}
        setPostModalOpen={setPostModalOpen}
        setSchoolDataSection={setSchoolDataSection}
        setActiveTab={setActiveTab}
      />

      {/* ================= PAGE EDITOR (FULL-SCREEN) ================= */}
      <PageEditorModal
        pageModalOpen={pageModalOpen}
        closePageModalSafely={closePageModalSafely}
        editingPage={editingPage}
        submittingPage={submittingPage}
        handleSavePage={handleSavePage}
        pageFormData={pageFormData}
        setPageFormData={setPageFormData}
        navMenuParents={navMenuParents}
        renderMenuIconPreview={renderMenuIconPreview}
        siteSettings={siteSettings}
        token={token}
        mediaList={mediaList}
        handleMediaUploadedFromField={handleMediaUploadedFromField}
        showNotification={showNotification}
        editorLinkTargets={editorLinkTargets}
        setPageModalOpen={setPageModalOpen}
        setSchoolDataSection={setSchoolDataSection}
        setActiveTab={setActiveTab}
      />

      {/* ================= USER MODAL (CREATE / EDIT) ================= */}
      {userModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
        >
          <div
            className="bg-white rounded-2xl sm:rounded-3xl max-w-md w-full shadow-2xl border border-neutral-200 relative my-auto animate-in fade-in zoom-in-95 duration-150 p-5 sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 sm:pb-4 border-b border-neutral-100 mb-4 sm:mb-5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-neutral-900">
                    {editingUser ? 'แก้ไขข้อมูลผู้ใช้' : 'เพิ่มผู้ใช้งานใหม่'}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-neutral-500">
                    {editingUser ? 'แก้ไขชื่อ สิทธิ์ หรือรีเซ็ตรหัสผ่าน' : 'สร้างบัญชีผู้ใช้สำหรับเข้าสู่ระบบหลังบ้าน'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setUserModalOpen(false)}
                className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-600 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-neutral-700 mb-1">
                  ชื่อ-นามสกุล หรือชื่อแสดง *
                </label>
                <input
                  type="text"
                  required
                  value={userFormData.name}
                  onChange={(e) => setUserFormData({ ...userFormData, name: e.target.value })}
                  placeholder="เช่น ครูสมชาย ใจดี"
                  className="w-full py-2.5 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">
                  ชื่อผู้ใช้งาน (Username) *
                </label>
                <input
                  type="text"
                  required
                  disabled={!!editingUser}
                  value={userFormData.username}
                  onChange={(e) => setUserFormData({ ...userFormData, username: e.target.value })}
                  placeholder="เช่น somchai_admin"
                  className={`w-full py-2.5 px-3 rounded-xl border text-xs outline-none ${
                    editingUser
                      ? 'bg-neutral-100 text-neutral-400 border-neutral-200 cursor-not-allowed'
                      : 'bg-neutral-50 border-neutral-200 focus:bg-white focus:border-emerald-500'
                  }`}
                />
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">
                  ระดับสิทธิ์ (Role) *
                </label>
                <select
                  value={userFormData.role}
                  disabled={editingUser && (editingUser.username === 'admin' || editingUser.id === currentUser?.id)}
                  onChange={(e) => setUserFormData({ ...userFormData, role: e.target.value })}
                  className={`w-full py-2.5 px-3 rounded-xl border text-xs outline-none ${
                    editingUser && (editingUser.username === 'admin' || editingUser.id === currentUser?.id)
                      ? 'bg-neutral-100 text-neutral-400 border-neutral-200 cursor-not-allowed'
                      : 'bg-neutral-50 border-neutral-200 focus:bg-white focus:border-emerald-500 cursor-pointer'
                  }`}
                >
                  <option value="admin">ผู้ดูแลระบบ (Admin) - จัดการได้ทุกส่วน</option>
                  <option value="editor">ผู้แก้ไขเนื้อหา (Editor) - จัดการข่าวสารและหน้าเพจ</option>
                  <option value="teacher">คุณครู / เจ้าหน้าที่ (Teacher)</option>
                </select>
                {editingUser && editingUser.username === 'admin' && (
                  <p className="text-xs text-amber-600 mt-1">
                    * บัญชีผู้ดูแลระบบหลัก (Super Admin) ได้รับการคุ้มครอง ไม่สามารถเปลี่ยนระดับสิทธิ์ได้
                  </p>
                )}
                {editingUser && editingUser.username !== 'admin' && editingUser.id === currentUser?.id && (
                  <p className="text-xs text-amber-600 mt-1">
                    * ไม่สามารถลดหรือเปลี่ยนระดับสิทธิ์ของบัญชีตนเองที่กำลังใช้งานอยู่ได้
                  </p>
                )}
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">
                  {editingUser ? 'รหัสผ่านใหม่ (เว้นว่างไว้หากไม่ต้องการเปลี่ยน)' : 'รหัสผ่าน (อย่างน้อย 4 ตัวอักษร) *'}
                </label>
                <input
                  type="password"
                  required={!editingUser}
                  value={userFormData.password}
                  onChange={(e) => setUserFormData({ ...userFormData, password: e.target.value })}
                  placeholder={editingUser ? 'กรอกเมื่อต้องการเปลี่ยนรหัสผ่านใหม่...' : 'ตั้งรหัสผ่านสำหรับเข้าสู่ระบบ...'}
                  className="w-full py-2.5 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-100 mt-5">
                <button
                  type="button"
                  onClick={() => setUserModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-neutral-600 hover:bg-neutral-100 font-semibold cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={submittingUser}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-sm"
                >
                  {submittingUser && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingUser ? 'บันทึกการแก้ไข' : 'สร้างผู้ใช้'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= AGENT KEY MODAL ================= */}
      {keyModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
        >
          <div
            className="bg-white rounded-2xl sm:rounded-3xl max-w-lg w-full shadow-2xl border border-neutral-200 relative my-auto animate-in fade-in zoom-in-95 duration-150 p-5 sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            {newlyCreatedKey ? (
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <Check className="w-6 h-6" />
                </div>
                <div className="text-center">
                  <h3 className="text-base font-bold text-neutral-900">สร้าง API Key สำเร็จแล้ว!</h3>
                  <p className="text-xs text-neutral-500 mt-1">
                    API Key สำหรับ <strong className="text-emerald-700">{newlyCreatedKey.name}</strong> พร้อมใช้งานแล้ว
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-neutral-900 text-white space-y-2">
                  <div className="text-xs text-neutral-400 flex items-center justify-between">
                    <span>API KEY (X-Agent-Key):</span>
                    <button
                      onClick={() => copyToClipboard(newlyCreatedKey.key)}
                      className="text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer font-mono"
                    >
                      {copiedKey ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedKey ? 'คัดลอกสำเร็จ' : 'คัดลอกคีย์'}</span>
                    </button>
                  </div>
                  <div className="font-mono text-xs text-emerald-300 break-all select-all py-1">
                    {newlyCreatedKey.key}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] leading-relaxed">
                  ⚠️ <strong>คำเตือน:</strong> โปรดคัดลอก API Key นี้เก็บไว้ทันที ท่านสามารถนำไปใส่ใน Header <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">X-Agent-Key</code> ของ AI Agent (เช่น Claude, Cursor, Gemini หรือ Python Agent)
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setNewlyCreatedKey(null);
                    setKeyModalOpen(false);
                  }}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold cursor-pointer shadow-sm transition"
                >
                  เสร็จสิ้น / ปิดหน้าต่าง
                </button>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between pb-3 sm:pb-4 border-b border-neutral-100 mb-4 sm:mb-5">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-neutral-900">
                        {editingKey ? 'แก้ไขข้อมูล API Key สำหรับ AI Agent' : 'สร้าง API Key สำหรับ AI Agent'}
                      </h3>
                      <p className="text-[11px] sm:text-xs text-neutral-500">
                        {editingKey
                          ? 'ปรับปรุงชื่อเรียก คำอธิบาย และชื่อผู้เขียนเริ่มต้นของ API Key'
                          : 'ออกรหัสยืนยันตัวตนสำหรับ AI Agent หรือบอทภายนอก'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setKeyModalOpen(false)}
                    className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-600 flex items-center justify-center transition cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleSaveKey} className="space-y-3.5 text-xs">
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">
                      ชื่อเรียกของ API Key *
                    </label>
                    <input
                      type="text"
                      required
                      value={keyFormData.name}
                      onChange={(e) => setKeyFormData({ ...keyFormData, name: e.target.value })}
                      placeholder="เช่น Claude Desktop, Cursor Agent, Gemini Bot"
                      className="w-full py-2.5 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">
                      คำอธิบายการใช้งาน (ทางเลือก)
                    </label>
                    <input
                      type="text"
                      value={keyFormData.description}
                      onChange={(e) => setKeyFormData({ ...keyFormData, description: e.target.value })}
                      placeholder="เช่น บอทสำหรับเขียนข่าวสารกิจกรรมวิชาการประจำสัปดาห์"
                      className="w-full py-2.5 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">
                      ชื่อผู้เขียนเริ่มต้น (Author Name) (ทางเลือก)
                    </label>
                    <input
                      type="text"
                      value={keyFormData.author_name}
                      onChange={(e) => setKeyFormData({ ...keyFormData, author_name: e.target.value })}
                      placeholder="เช่น งานประชาสัมพันธ์, ครูกิตติยศ, AI Reporter"
                      className="w-full py-2.5 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                    />
                    <p className="text-[11px] text-neutral-400 mt-1">
                      ใช้เป็นชื่อผู้เขียนอัตโนมัติเมื่อ AI Agent หรือ MCP สร้างข่าวด้วยคีย์นี้โดยไม่ได้ระบุ author
                    </p>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-100 mt-5">
                    <button
                      type="button"
                      onClick={() => setKeyModalOpen(false)}
                      className="px-4 py-2 rounded-xl text-neutral-600 hover:bg-neutral-100 font-semibold cursor-pointer"
                    >
                      ยกเลิก
                    </button>
                    <button
                      type="submit"
                      disabled={submittingKey}
                      className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-sm"
                    >
                      {submittingKey && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>{editingKey ? 'บันทึกการแก้ไข' : 'สร้างและออกคีย์ (Generate Key)'}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= FORCE CHANGE PASSWORD MODAL (ON FIRST LOGIN) ================= */}
      {mustChangePassword && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-md w-full shadow-2xl border border-neutral-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-gradient-to-br from-amber-600 via-amber-700 to-amber-800 p-5 sm:p-6 text-white text-center">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 p-2.5 flex items-center justify-center mx-auto mb-3 shadow-md">
                <Key className="w-6 h-6 sm:w-7 sm:h-7 text-amber-200" />
              </div>
              <h3 className="text-base sm:text-lg font-bold tracking-tight">เข้าสู่ระบบครั้งแรก: บังคับเปลี่ยนรหัสผ่าน</h3>
              <p className="text-amber-100/90 text-[11px] sm:text-xs mt-1">
                เพื่อความปลอดภัยของเว็บไซต์โรงเรียน ท่านต้องเปลี่ยนรหัสผ่านเพื่อความปลอดภัยก่อนเริ่มใช้งาน
              </p>
            </div>

            <form onSubmit={handleForceChangePassword} className="p-6 space-y-4 text-xs">
              {forcePasswordError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                  <span>{forcePasswordError}</span>
                </div>
              )}

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">
                  รหัสผ่านเดิม *
                </label>
                <input
                  type="password"
                  required
                  value={forceOldPassword}
                  onChange={(e) => setForceOldPassword(e.target.value)}
                  placeholder="กรอกรหัสผ่านเดิม..."
                  className="w-full py-2.5 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-amber-500 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">
                  รหัสผ่านใหม่ (อย่างน้อย 4 ตัวอักษร) *
                </label>
                <input
                  type="password"
                  required
                  value={forceNewPassword}
                  onChange={(e) => setForceNewPassword(e.target.value)}
                  placeholder="ตั้งรหัสผ่านใหม่..."
                  className="w-full py-2.5 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-amber-500 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">
                  ยืนยันรหัสผ่านใหม่อีกครั้ง *
                </label>
                <input
                  type="password"
                  required
                  value={forceConfirmPassword}
                  onChange={(e) => setForceConfirmPassword(e.target.value)}
                  placeholder="กรอกรหัสผ่านใหม่อีกครั้งเพื่อยืนยัน..."
                  className="w-full py-2.5 px-3 bg-neutral-50 rounded-xl border border-neutral-200 focus:bg-white focus:border-amber-500 outline-none"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={forcePasswordLoading}
                  className="w-full py-3 px-4 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-semibold transition shadow-md shadow-amber-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {forcePasswordLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>กำลังบันทึกรหัสผ่านใหม่...</span>
                    </>
                  ) : (
                    <>
                      <Key className="w-4 h-4" />
                      <span>บันทึกรหัสผ่านใหม่และเข้าใช้งานระบบ</span>
                    </>
                  )}
                </button>
              </div>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={onLogout}
                  className="text-[11px] text-neutral-400 hover:text-neutral-600 cursor-pointer"
                >
                  ออกจากระบบ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
