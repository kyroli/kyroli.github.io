function formatEnCounts(groups: number, sites: number): string {
  const g = `${groups} ${groups === 1 ? 'group' : 'groups'}`;
  const s = `${sites} ${sites === 1 ? 'site' : 'sites'}`;
  return `${g} (${s})`;
}

const MESSAGES_EN = {
  UI: {
    APP_NAME: 'Kilonova',
    SUBTITLE: 'Personal Startpage',
    CONFIRM: 'Confirm',
    CANCEL: 'Cancel',
    COMPLETE: 'Complete',
    RESET: 'Reset',
    WAITING: 'Connecting...',
    SYNCING: 'Syncing',
    SAVE_AND_SYNC: 'Save & Sync',
    OVERWRITE_CLOUD: 'Overwrite Cloud',
    USE_CLOUD: 'Use Cloud',
    APPEND_IMPORT: 'Append',
    OVERWRITE_RESTORE: 'Overwrite',
    CHECK_CONFIG: 'Check Config',
    CONFIRM_ACTION: 'Confirm Action',
    EMPTY_GROUPS: 'No bookmark groups yet',
    TIP_CONFIG_GITHUB: 'Edit locally or connect GitHub to sync across devices',
    TIP_CONFIG_TOKEN: 'Configure GitHub to enable sync',
    TIP_ENTER_EDIT: 'Enter Edit Mode',
    TIP_EXIT_EDIT: 'Exit Edit Mode',
    TIP_SWITCH_THEME: 'Switch Theme',
    TIP_DRAG_SORT: 'Drag to reorder',
    TIP_RENAME_GROUP: 'Rename',
    TIP_DELETE_GROUP: 'Delete Group',
    TIP_DELETE_SITE: 'Delete Shortcut',
    NEW_GROUP: 'New Group',
    NEW_SITE: 'Add Site',
    TIP_SWITCH_ENGINE: 'Switch Search Engine',
    MANAGE_ENGINES: 'Manage Search Engines',
    SEARCH: 'Search',
    SEARCH_PLACEHOLDER: (engine: string) => `Search ${engine}...`,
    MOVE_UP: 'Move Up',
    MOVE_DOWN: 'Move Down',
    STATUS_OFFLINE: 'Offline Mode',
    STATUS_NO_CONFIG: 'Sync not configured',
    STATUS_SYNC_ERROR: 'Sync Error',
    STATUS_SYNCING: 'Syncing...',
    STATUS_UNSAVED: 'Unsaved changes',
    STATUS_SAVED: 'Data synced',
    CATEGORY_NAV: 'Categories',
    IMPORTED_BOOKMARKS: 'Imported Bookmarks',
    DESCRIPTION: 'A personal browser startpage and bookmark manager.'
  },

  MODAL: {
    CONFIG_TITLE: 'Connect GitHub DataSource',
    CONFIG_LABEL_REPO: 'Repository (user/repo)',
    CONFIG_LABEL_TOKEN: 'Access Token (Fine-grained PATs)',
    CONFIG_PLACEHOLDER_REPO: 'username/repo',
    CONFIG_PLACEHOLDER_TOKEN: 'ghp_...',
    EXPORT_DATA: 'Export Backup',
    IMPORT_DATA: 'Import Data',
    EXPORT_TITLE: 'Export data to JSON',
    IMPORT_TITLE: 'JSON backup (overwrites)\nBookmarks HTML (appends)',
    DISCONNECT: 'Disconnect',
    DISCONNECT_TITLE: 'Clear local GitHub credentials (keeps local bookmarks)',

    GROUP_TITLE_NEW: 'New Group',
    GROUP_TITLE_EDIT: 'Edit Group Name',
    GROUP_PLACEHOLDER: 'Enter group name...',

    SITE_TITLE_NEW: 'Add New Site',
    SITE_TITLE_EDIT: 'Edit Site Info',
    SITE_LABEL_NAME: 'Site Title',
    SITE_LABEL_URL: 'URL',
    SITE_NAME_PLACEHOLDER: 'Site Title (e.g. Google)',
    SITE_URL_PLACEHOLDER: 'URL (e.g. https://www.google.com/)',

    ENGINE_TITLE: 'Manage Search Engines',
    ENGINE_TITLE_NEW: 'Add Search Engine',
    ENGINE_TITLE_EDIT: 'Edit Search Engine',
    ENGINE_ADD: 'Add Engine',
    ENGINE_RESET: 'Reset Defaults',
    ENGINE_LABEL_NAME: 'Engine Name',
    ENGINE_LABEL_URL: 'Search URL Template',
    ENGINE_NAME_PLACEHOLDER: 'Engine Name (e.g. GitHub)',
    ENGINE_URL_PLACEHOLDER: 'https://github.com/search?q=%s',
    ENGINE_URL_HINT: 'Use %s or {query} for the search term, or leave it at the end.',
    ENGINE_EDIT: 'Edit Engine',
    ENGINE_DELETE: 'Delete Engine'
  },

  TOAST: {
    SYNC_SUCCESS: 'Synced successfully',
    RESET_SUCCESS: 'Data reset',
    FORCE_PUSH_SUCCESS: 'Cloud data overwritten',
    BACKUP_DOWNLOADED: 'Backup file downloaded',
    RESTORE_SUCCESS: 'Data restored successfully',
    IMPORT_BOOKMARKS_SUCCESS: (groups: number, sites: number) =>
      `Appended ${formatEnCounts(groups, sites)}`,
    CONFIG_SAVED: 'GitHub connected',
    CONFIG_DISCONNECTED: 'GitHub disconnected',
    GROUP_RENAMED: 'Group name updated',
    GROUP_ADDED: 'New group added',
    GROUP_DELETED: 'Group deleted',
    SITE_SAVED: 'Site info saved',
    SITE_DELETED: 'Site deleted',
    ENGINE_SAVED: 'Search engine saved',
    ENGINE_DELETED: 'Search engine deleted',
    ENGINE_RESET: 'Search engines reset to defaults',

    SYNC_FAIL_PREFIX: 'Sync interrupted: ',
    FORCE_PUSH_FAIL: 'Force push failed, check network',
    INVALID_BACKUP: 'Invalid backup file',
    NO_VALID_BOOKMARKS: 'No valid bookmarks found',
    IMPORT_FAIL_FORMAT: 'Import failed: incorrect format',
    UNKNOWN_ERROR: 'Unknown error occurred',
    CONFIG_INCOMPLETE: 'Incomplete configuration',
    CONFIG_FORMAT_ERROR: 'Invalid repository format (user/repo)',
    GROUP_NAME_REQUIRED: 'Group name is required',
    SITE_INFO_REQUIRED: 'Title and URL are required',
    ENGINE_INFO_REQUIRED: 'Engine name and URL template are required',
    SITE_PROTOCOL_ERROR: 'Only HTTP or HTTPS protocols are supported',
    SITE_URL_ERROR: 'Invalid URL format',
    GROUP_NOT_FOUND: 'Group not found',
    REMOTE_EMPTY: 'Remote repository is empty'
  },

  CONFIRM: {
    CONFLICT_FORCE:
      'Local data differs from the cloud version.\n\nChoose whether to overwrite the cloud version or replace local data with the cloud version.',
    DISCONNECT:
      'Clear saved GitHub repository and access token from this browser?\nYour local bookmarks will be kept.',
    RESTORE:
      'Are you sure you want to overwrite all current data with this backup?\nThis action cannot be undone.',
    APPEND_BOOKMARKS: (groups: number, sites: number) =>
      `Append ${formatEnCounts(groups, sites)} to the end of your bookmarks?\nExisting bookmarks and search engines will not be overwritten.`,
    DISCARD_CHANGES: 'Discard all unsaved changes and reset?',
    DELETE_SITE: 'Remove this website shortcut?',
    DELETE_GROUP: (name: string) => `Delete group "${name}" and all its sites?`
  },

  ERRORS: {
    REPO_NOT_FOUND: 'Repository not found (404)',
    TOKEN_INVALID: 'Invalid or expired Access Token',
    PERMISSION_DENIED: 'Permission denied (403): check token Contents read/write access',
    CONFLICT: 'Data version conflict',
    VALIDATION_FAILED: 'GitHub rejected update (422): sync conflict or invalid payload',
    UNKNOWN: 'Unknown network error'
  }
};

const MESSAGES_ZH = {
  UI: {
    APP_NAME: 'Kilonova',
    SUBTITLE: 'Personal Startpage',
    CONFIRM: '确认',
    CANCEL: '取消',
    COMPLETE: '完成',
    RESET: '重置',
    WAITING: '连接中...',
    SYNCING: '同步中',
    SAVE_AND_SYNC: '保存并同步',
    OVERWRITE_CLOUD: '覆盖云端',
    USE_CLOUD: '采用云端',
    APPEND_IMPORT: '追加导入',
    OVERWRITE_RESTORE: '覆盖恢复',
    CHECK_CONFIG: '检查配置',
    CONFIRM_ACTION: '确认操作',
    EMPTY_GROUPS: '暂无书签分组',
    TIP_CONFIG_GITHUB: '可直接本地编辑，或连接 GitHub 跨设备同步',
    TIP_CONFIG_TOKEN: '配置 GitHub 以启用同步',
    TIP_ENTER_EDIT: '进入编辑模式',
    TIP_EXIT_EDIT: '退出编辑模式',
    TIP_SWITCH_THEME: '切换主题',
    TIP_DRAG_SORT: '拖拽排序',
    TIP_RENAME_GROUP: '重命名',
    TIP_DELETE_GROUP: '删除分组',
    TIP_DELETE_SITE: '删除快捷方式',
    NEW_GROUP: '新建分组',
    NEW_SITE: '添加网站',
    TIP_SWITCH_ENGINE: '切换搜索引擎',
    MANAGE_ENGINES: '管理搜索引擎',
    SEARCH: '搜索',
    SEARCH_PLACEHOLDER: (engine: string) => `使用 ${engine} 搜索...`,
    MOVE_UP: '上移',
    MOVE_DOWN: '下移',
    STATUS_OFFLINE: '离线模式',
    STATUS_NO_CONFIG: '未配置同步',
    STATUS_SYNC_ERROR: '同步错误',
    STATUS_SYNCING: '同步中...',
    STATUS_UNSAVED: '未保存的更改',
    STATUS_SAVED: '数据已同步',
    CATEGORY_NAV: '分组导航',
    IMPORTED_BOOKMARKS: '导入的书签',
    DESCRIPTION: '简单的个人书签/起始页/网址导航'
  },

  MODAL: {
    CONFIG_TITLE: '连接 GitHub 数据源',
    CONFIG_LABEL_REPO: '仓库 (用户名/仓库名)',
    CONFIG_LABEL_TOKEN: '访问令牌 (Fine-grained PATs)',
    CONFIG_PLACEHOLDER_REPO: 'username/repo',
    CONFIG_PLACEHOLDER_TOKEN: 'ghp_...',
    EXPORT_DATA: '导出备份',
    IMPORT_DATA: '导入数据',
    EXPORT_TITLE: '将数据导出为 JSON 文件',
    IMPORT_TITLE: 'JSON 备份（覆盖）\n书签 HTML（追加）',
    DISCONNECT: '断开连接',
    DISCONNECT_TITLE: '清除本地 GitHub 凭证（保留本地书签数据）',

    GROUP_TITLE_NEW: '新建分组',
    GROUP_TITLE_EDIT: '编辑分组名称',
    GROUP_PLACEHOLDER: '输入分组名称...',

    SITE_TITLE_NEW: '添加新网站',
    SITE_TITLE_EDIT: '编辑网站信息',
    SITE_LABEL_NAME: '网站名称',
    SITE_LABEL_URL: '网站地址',
    SITE_NAME_PLACEHOLDER: '网站名称 (例如: Google)',
    SITE_URL_PLACEHOLDER: '网址 (例如: https://www.google.com/)',

    ENGINE_TITLE: '管理搜索引擎',
    ENGINE_TITLE_NEW: '添加搜索引擎',
    ENGINE_TITLE_EDIT: '编辑搜索引擎',
    ENGINE_ADD: '添加引擎',
    ENGINE_RESET: '恢复默认',
    ENGINE_LABEL_NAME: '引擎名称',
    ENGINE_LABEL_URL: '搜索 URL 模板',
    ENGINE_NAME_PLACEHOLDER: '引擎名称 (例如: GitHub)',
    ENGINE_URL_PLACEHOLDER: 'https://github.com/search?q=%s',
    ENGINE_URL_HINT: '使用 %s 或 {query} 占位搜索词，不填则默认拼接在末尾。',
    ENGINE_EDIT: '编辑引擎',
    ENGINE_DELETE: '删除引擎'
  },

  TOAST: {
    SYNC_SUCCESS: '同步成功',
    RESET_SUCCESS: '数据已重置',
    FORCE_PUSH_SUCCESS: '已覆盖云端数据',
    BACKUP_DOWNLOADED: '备份文件已下载',
    RESTORE_SUCCESS: '数据恢复成功',
    IMPORT_BOOKMARKS_SUCCESS: (groups: number, sites: number) =>
      `已追加 ${groups} 个分组（${sites} 个网站）`,
    CONFIG_SAVED: 'GitHub 已连接',
    CONFIG_DISCONNECTED: '已断开 GitHub 连接',
    GROUP_RENAMED: '分组名称已更新',
    GROUP_ADDED: '已添加新分组',
    GROUP_DELETED: '分组已删除',
    SITE_SAVED: '网站信息已保存',
    SITE_DELETED: '网站已删除',
    ENGINE_SAVED: '搜索引擎已保存',
    ENGINE_DELETED: '搜索引擎已删除',
    ENGINE_RESET: '已恢复默认搜索引擎',

    SYNC_FAIL_PREFIX: '同步中断：',
    FORCE_PUSH_FAIL: '强制推送失败，请检查网络',
    INVALID_BACKUP: '无效的备份文件',
    NO_VALID_BOOKMARKS: '未找到可导入的有效书签',
    IMPORT_FAIL_FORMAT: '导入失败：格式不正确',
    UNKNOWN_ERROR: '发生未知错误',
    CONFIG_INCOMPLETE: '配置不完整',
    CONFIG_FORMAT_ERROR: '无效的仓库格式 (用户名/仓库名)',
    GROUP_NAME_REQUIRED: '分组名称不能为空',
    SITE_INFO_REQUIRED: '标题和网址不能为空',
    ENGINE_INFO_REQUIRED: '引擎名称和搜索 URL 模板不能为空',
    SITE_PROTOCOL_ERROR: '仅支持 HTTP 或 HTTPS 协议',
    SITE_URL_ERROR: '无效的网址格式',
    GROUP_NOT_FOUND: '未找到分组',
    REMOTE_EMPTY: '远程仓库为空'
  },

  CONFIRM: {
    CONFLICT_FORCE: '本地数据与云端版本存在差异。\n\n请选择用本地数据覆盖云端，或采用云端版本。',
    DISCONNECT: '清除当前浏览器中保存的 GitHub 仓库与访问令牌？\n本地书签数据将被保留。',
    RESTORE: '确定要用此备份覆盖当前所有数据吗？\n此操作无法撤销。',
    APPEND_BOOKMARKS: (groups: number, sites: number) =>
      `将追加 ${groups} 个分组（共 ${sites} 个网站）到现有列表末尾。\n已有书签与搜索引擎不会被覆盖。`,
    DISCARD_CHANGES: '放弃所有未保存的更改并重置？',
    DELETE_SITE: '移除此网站快捷方式？',
    DELETE_GROUP: (name: string) => `删除分组 "${name}" 及其所有网站？`
  },

  ERRORS: {
    REPO_NOT_FOUND: '未找到仓库 (404)',
    TOKEN_INVALID: '访问令牌无效或已过期',
    PERMISSION_DENIED: '权限不足 (403)：请检查令牌的 Contents 读写权限',
    CONFLICT: '数据版本冲突',
    VALIDATION_FAILED: 'GitHub 拒绝更新 (422)：数据版本不一致或内容无效',
    UNKNOWN: '未知网络错误'
  }
} as const satisfies typeof MESSAGES_EN;

export const IS_ZH = navigator.language.toLowerCase().startsWith('zh');

export const MESSAGES = IS_ZH ? MESSAGES_ZH : MESSAGES_EN;
