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
import CustomizerTab from './tabs/CustomizerTab';
import SettingsTab from './tabs/SettingsTab';
import UserModal from './modals/UserModal';
import AgentKeyModal from './modals/AgentKeyModal';
import ForceChangePasswordModal from './modals/ForceChangePasswordModal';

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
        fetchPosts({ limit: 500 }, token).catch(() => []),
        fetchCategories().catch(() => []),
        fetchPages().catch(() => []),
        fetchMenu().catch(() => []),
        fetchMedia(200).catch(() => []),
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
      const updatedPosts = await fetchPosts({ limit: 500 }, token);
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
              <div className="lg:hidden fixed inset-0 z-50 flex">
                <div
                  className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
                  onClick={() => setMobileNavOpen(false)}
                />
                <aside className="relative z-10 w-72 max-w-[85vw] bg-white h-full shadow-2xl overflow-y-auto flex flex-col">
                  <div className="px-4 h-14 border-b border-neutral-200 flex items-center justify-between shrink-0">
                    <span className="text-sm font-bold text-neutral-900">เมนูจัดการเว็บไซต์</span>
                    <button
                      type="button"
                      onClick={() => setMobileNavOpen(false)}
                      className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 cursor-pointer"
                      aria-label="ปิดเมนู"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex-1 overflow-y-auto pb-[calc(env(safe-area-inset-bottom,16px)+16px)]">
                    {renderNavContent()}
                  </div>
                </aside>
              </div>
            )}

            {/* Main Container */}
            <main className="flex-1 min-w-0 max-w-6xl w-full mx-auto p-3.5 sm:p-6 lg:p-8 pb-24 md:pb-8">
        {(() => {
          const activeGroup = navGroups.find((g) => g.items.some((i) => i.active));
          const activeItem = activeGroup?.items.find((i) => i.active);
          const isAccountPage = activeTab === 'settings' && settingsSection === 'account';
          const pageTitle = isAccountPage ? 'เปลี่ยนรหัสผ่านของฉัน' : activeItem?.label;
          const groupTitle = isAccountPage ? 'บัญชีผู้ใช้' : activeGroup?.label;
          if (!pageTitle) return null;
          return (
            <div className="mb-4 sm:mb-5">
              {groupTitle && (
                <p className="text-xs font-medium text-neutral-500 mb-0.5">{groupTitle}</p>
              )}
              <h1 className="text-lg sm:text-xl font-bold text-neutral-900 tracking-tight">
                {pageTitle}
              </h1>
            </div>
          );
        })()}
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
            isAdmin={isAdmin}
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
          <CustomizerTab
            homepageConfig={homepageConfig}
            setHomepageConfigState={setHomepageConfigState}
            siteSettings={siteSettings}
            savingHomepage={savingHomepage}
            handleSaveHomepageConfig={handleSaveHomepageConfig}
          />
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
        {activeTab === 'settings' && (
          <SettingsTab
            siteSettings={siteSettings}
            setSiteSettingsState={setSiteSettingsState}
            settingsSection={settingsSection}
            setSettingsSection={setSettingsSection}
            isAdmin={isAdmin}
            savingSettings={savingSettings}
            handleSaveSiteSettings={handleSaveSiteSettings}
            handleMediaUploadedFromField={handleMediaUploadedFromField}
            mediaList={mediaList}
            token={token}
            showNotification={showNotification}
            onSiteSettingsUpdated={onSiteSettingsUpdated}
            loadAllData={loadAllData}
            updateInfo={updateInfo}
            setUpdateInfo={setUpdateInfo}
            currentUser={currentUser}
            oldPassword={oldPassword}
            setOldPassword={setOldPassword}
            newPassword={newPassword}
            setNewPassword={setNewPassword}
            confirmPassword={confirmPassword}
            setConfirmPassword={setConfirmPassword}
            passwordLoading={passwordLoading}
            handleChangePassword={handleChangePassword}
            navigateTo={navigateTo}
            confirm={confirm}
          />
        )}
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
      <UserModal
        userModalOpen={userModalOpen}
        setUserModalOpen={setUserModalOpen}
        editingUser={editingUser}
        userFormData={userFormData}
        setUserFormData={setUserFormData}
        submittingUser={submittingUser}
        handleSaveUser={handleSaveUser}
        currentUser={currentUser}
      />

      {/* ================= AGENT KEY MODAL ================= */}
      <AgentKeyModal
        keyModalOpen={keyModalOpen}
        setKeyModalOpen={setKeyModalOpen}
        editingKey={editingKey}
        keyFormData={keyFormData}
        setKeyFormData={setKeyFormData}
        newlyCreatedKey={newlyCreatedKey}
        setNewlyCreatedKey={setNewlyCreatedKey}
        copiedKey={copiedKey}
        copyToClipboard={copyToClipboard}
        submittingKey={submittingKey}
        handleSaveKey={handleSaveKey}
      />

      {/* ================= FORCE CHANGE PASSWORD MODAL (ON FIRST LOGIN) ================= */}
      <ForceChangePasswordModal
        mustChangePassword={mustChangePassword}
        forceOldPassword={forceOldPassword}
        setForceOldPassword={setForceOldPassword}
        forceNewPassword={forceNewPassword}
        setForceNewPassword={setForceNewPassword}
        forceConfirmPassword={forceConfirmPassword}
        setForceConfirmPassword={setForceConfirmPassword}
        forcePasswordError={forcePasswordError}
        forcePasswordLoading={forcePasswordLoading}
        handleForceChangePassword={handleForceChangePassword}
        onLogout={onLogout}
      />


    </div>
  );
}
