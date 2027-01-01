import type { DeepPartial } from '../../messages'
import type { Messages } from '../en'

export const zhSpotlight: DeepPartial<Pick<Messages, 'spotlight'>> = {
  spotlight: {
    dialog: {
      label: '命令面板',
    },
    input: {
      rootPlaceholder: '输入命令或搜索…',
      scopePlaceholder: '输入以搜索…',
      searchCommands: '搜索命令',
      enterArg: '输入{label}',
      valueFallback: '值',
    },
    confirm: {
      announcement: '再按一次 Enter 确认',
      rowPrompt: '再按一次 ↵ 确认',
      rowAria: '{title} — 再按一次 Enter 确认',
    },
    footer: {
      navigate: '导航',
      run: '运行',
      enter: '进入',
      back: '返回',
      close: '关闭',
      next: '下一步',
      cancel: '取消',
      backEmptyKey: '⌫ 空',
    },
    results: {
      listboxLabel: '命令结果',
      argListLabel: '参数收集',
      argPlaceholder: '输入值…',
      noOptions: '没有匹配“{query}”的选项',
      noResults: '未找到“{query}”的结果',
      noCommands: '暂无可用命令',
      groupCount: '{count} 项',
      scopeBreadcrumb: '作用域：{scopes}',
    },
    groups: {
      navigation: '导航',
      editor: '编辑器',
      pages: '页面',
      content: '内容',
      data: '数据',
      media: '媒体',
      visualComponents: '可视化组件',
      framework: '框架',
      plugins: '插件',
      users: '用户',
      account: '账号',
      settings: '设置',
      preview: '预览',
      branches: '分支',
      ai: 'AI 助手',
      help: '帮助',
      recent: '最近使用',
      results: '结果',
    },
    help: {
      scopes: {
        global: '全局',
        editor: '编辑器',
        canvas: '画布与图层',
        panels: '面板',
      },
    },
    keybindings: {
      openSpotlight: '打开命令面板',
    },
    providers: {
      pages: '页面',
      content: '内容',
      data: '数据',
      media: '媒体',
      branches: '分支',
      pluginPages: '插件页面',
      siteFiles: '站点文件',
      branchSwitchTo: '切换到 {name}',
      branchFrom: '分支自 {id}',
      branchLiveSite: '线上站点',
    },
    scopes: {
      editor: {
        title: '编辑器',
        placeholder: '搜索编辑器命令…',
      },
      pages: {
        title: '切换到页面',
        placeholder: '搜索页面…',
      },
      breakpoints: {
        title: '切换视口',
        placeholder: '搜索视口…',
      },
      visualComponents: {
        title: '打开可视化组件',
        placeholder: '搜索可视化组件…',
      },
      content: {
        title: '打开内容文档',
        placeholder: '搜索内容…',
        commands: {
          newDocument: {
            title: '新建内容文档…',
            subtitle: '在当前集合中创建新的未命名文档',
          },
          createCollection: {
            title: '创建集合…',
            subtitle: '添加新的内容集合',
          },
          openMedia: {
            title: '打开媒体选择器…',
            subtitle: '浏览并插入媒体资源',
          },
        },
      },
      data: {
        title: '打开数据表',
        placeholder: '搜索数据表…',
        commands: {
          newTable: {
            title: '新建数据表…',
            subtitle: '创建新的结构化数据表',
          },
          newField: {
            title: '在当前表中新建字段…',
            subtitle: '向当前打开的数据表添加字段',
          },
        },
      },
      media: {
        title: '打开文件',
        placeholder: '搜索媒体文件…',
        commands: {
          uploadFile: {
            title: '上传文件…',
            subtitle: '上传新的图片、视频或文档',
          },
          newFolder: {
            title: '新建文件夹…',
            subtitle: '在媒体库中创建新文件夹',
            argLabel: '文件夹名称',
            argPlaceholder: '我的文件夹',
          },
        },
      },
      plugins: {
        title: '打开插件',
        placeholder: '搜索插件…',
        commands: {
          install: {
            title: '安装插件…',
            subtitle: '上传插件包（.zip）',
          },
          runCommand: {
            title: '运行插件命令…',
            subtitle: '浏览并执行已注册的插件命令',
          },
        },
      },
      users: {
        title: '打开用户',
        placeholder: '搜索用户…',
      },
      settings: {
        title: '设置',
        placeholder: '搜索设置分区…',
        commands: {
          general: {
            title: '通用',
            subtitle: '站点名称、描述和通用设置',
          },
          publishing: {
            title: '发布',
            subtitle: '配置发布和部署设置',
          },
          preferences: {
            title: '偏好设置',
            subtitle: '编辑器偏好和自动保存设置',
          },
          shortcuts: {
            title: '键盘快捷键',
            subtitle: '查看并自定义键盘快捷键',
          },
        },
      },
      help: {
        title: '键盘快捷键',
        placeholder: '搜索快捷键…',
      },
      codeEditor: {
        title: '在代码编辑器中打开文件',
        placeholder: '搜索站点文件…',
      },
      pluginCommands: {
        title: '运行插件命令',
        placeholder: '搜索插件命令…',
      },
    },
    commands: {
      navigation: {
        goToSite: {
          title: '前往站点编辑器',
          subtitle: '打开可视化编辑器',
        },
        goToContent: {
          title: '前往内容',
          subtitle: '管理内容文档',
        },
        goToData: {
          title: '前往数据',
          subtitle: '管理结构化数据表',
        },
        goToMedia: {
          title: '前往媒体',
          subtitle: '管理已上传的媒体文件',
        },
        goToPlugins: {
          title: '前往插件',
          subtitle: '管理已安装的插件',
        },
        goToAi: {
          title: '前往 AI 设置',
          subtitle: '管理服务商、默认项、连接和用量',
        },
        goToEmail: {
          title: '前往邮件',
          subtitle: '管理连接器、发件人、模板和投递记录',
        },
        goToUsers: {
          title: '前往用户',
          subtitle: '管理用户和角色',
        },
        goToAccount: {
          title: '前往账号',
          subtitle: '管理你的资料与安全',
        },
      },
      account: {
        profile: {
          title: '编辑资料',
          subtitle: '更新你的名字、邮箱和头像',
        },
        signOut: {
          title: '退出登录',
          subtitle: '结束当前会话',
        },
      },
      editor: {
        publish: {
          title: '发布',
          subtitle: '将当前草稿发布到生产环境',
        },
        undo: {
          title: '撤销',
          subtitle: '撤销上一次修改',
        },
        redo: {
          title: '重做',
          subtitle: '重做上一次撤销的修改',
        },
      },
      layers: {
        duplicate: {
          title: '创建图层副本',
          subtitle: '复制选中的图层',
        },
        delete: {
          title: '删除图层',
          subtitle: '从页面中移除选中的图层',
        },
        copy: {
          title: '复制图层',
          subtitle: '将选中的图层复制到剪贴板',
        },
        cut: {
          title: '剪切图层',
          subtitle: '将选中的图层剪切到剪贴板',
        },
        paste: {
          title: '粘贴图层',
          subtitle: '从剪贴板粘贴到选中的图层',
        },
        rename: {
          title: '重命名图层…',
          subtitle: '为选中的图层设置自定义标签',
          argLabel: '图层标签',
          argPlaceholder: '例如：Hero Section',
        },
        toggleLock: {
          title: '切换图层锁定',
          subtitle: '锁定或解锁选中的图层',
        },
        toggleVisibility: {
          title: '切换图层可见性',
          subtitle: '隐藏或显示选中的图层',
        },
        wrapInContainer: {
          title: '将图层包裹到容器',
          subtitle: '将选中的图层包裹到新容器中',
        },
        moveUp: {
          title: '图层上移',
          subtitle: '将选中的图层上移一位',
        },
        moveDown: {
          title: '图层下移',
          subtitle: '将选中的图层下移一位',
        },
        selectParent: {
          title: '选择父图层',
          subtitle: '将选择移动到当前图层的父级',
        },
        selectFirstChild: {
          title: '选择第一个子图层',
          subtitle: '将选择移动到当前图层的第一个子级',
        },
      },
      panels: {
        toggleExplorer: {
          title: '切换资源管理器面板',
          subtitle: '显示或隐藏资源管理器（图层 / 页面 / 媒体）面板',
        },
        showLayers: {
          title: '显示图层',
          subtitle: '在图层（DOM 树）标签页打开资源管理器面板',
        },
        showSite: {
          title: '显示站点',
          subtitle: '在站点（页面 / 模板 / 组件）标签页打开资源管理器面板',
        },
        showCode: {
          title: '显示代码',
          subtitle: '在代码（样式表 / 脚本）标签页打开资源管理器面板',
        },
        toggleSelectors: {
          title: '切换选择器面板',
          subtitle: '显示或隐藏 CSS 选择器面板',
        },
        toggleFramework: {
          title: '切换框架面板',
          subtitle: '显示或隐藏设计令牌框架面板（颜色、字体、间距）',
        },
        showMedia: {
          title: '显示媒体',
          subtitle: '在媒体（资源库）标签页打开资源管理器面板',
        },
        toggleDependencies: {
          title: '切换依赖面板',
          subtitle: '显示或隐藏站点依赖面板',
        },
        toggleAgent: {
          title: '切换 AI 助手面板',
          subtitle: '显示或隐藏 AI 助手面板',
        },
        toggleProperties: {
          title: '切换属性面板',
          subtitle: '显示或隐藏属性面板',
        },
        toggleCodeEditor: {
          title: '切换代码编辑器面板',
          subtitle: '显示或隐藏浮动代码编辑器',
        },
        cycleFocus: {
          title: '循环切换面板焦点',
          subtitle: '在画布、图层和属性之间移动键盘焦点',
        },
      },
      settings: {
        open: {
          title: '打开设置',
          subtitle: '通用、快捷键、发布、偏好设置',
        },
        openPreferences: {
          title: '打开设置 → 偏好设置',
          subtitle: '编辑器偏好和自动保存设置',
        },
        openPublishing: {
          title: '打开设置 → 发布',
          subtitle: '配置发布和部署设置',
        },
        togglePreference: '切换：{label}',
        setPreference: '设置：{label}…',
      },
      help: {
        shortcuts: {
          title: '显示键盘快捷键',
          subtitle: '浏览所有键盘快捷键',
        },
        documentation: {
          title: '打开文档',
          subtitle: '查看 Instatic 文档',
        },
        reportIssue: {
          title: '报告问题',
          subtitle: '打开 GitHub Issues 报告缺陷或请求功能',
        },
        about: {
          title: '关于 Instatic',
          subtitle: '版本信息和许可证',
        },
        copyEnvInfo: {
          title: '复制环境信息',
          subtitle: '复制浏览器、操作系统和版本信息用于问题反馈',
        },
      },
      pages: {
        switchPage: {
          title: '切换到页面…',
          subtitle: '导航到其他页面',
        },
        newPage: {
          title: '新建页面…',
          subtitle: '在当前站点中创建新页面',
          argLabel: '页面标题',
          argPlaceholder: '例如：关于我们',
        },
        renamePage: {
          title: '重命名当前页面…',
          subtitle: '修改当前页面的标题',
          argLabel: '新标题',
          argPlaceholder: '例如：关于我们',
        },
        duplicatePage: {
          title: '复制当前页面…',
          subtitle: '创建当前页面的副本',
          argLabel: '副本标题',
          argPlaceholder: '例如：关于我们（副本）',
        },
        deletePage: {
          title: '删除当前页面',
          subtitle: '永久移除当前页面',
        },
      },
      breakpoints: {
        switch: {
          title: '切换视口…',
          subtitle: '更改当前画布视口',
        },
      },
      content: {
        newDocument: {
          title: '新建内容文档…',
          subtitle: '创建新的博客文章、文章或内容条目',
        },
        newCollection: {
          title: '新建内容集合…',
          subtitle: '创建新集合（文档分组）',
        },
      },
      media: {
        upload: {
          title: '上传媒体…',
          subtitle: '上传图片、视频或其他文件',
        },
        newFolder: {
          title: '新建媒体文件夹…',
          subtitle: '创建文件夹以整理上传的文件',
        },
      },
      data: {
        newTable: {
          title: '新建数据表…',
          subtitle: '创建新的结构化数据表',
        },
      },
      framework: {
        open: {
          title: '打开框架面板',
          subtitle: '设计令牌总览——颜色、字体、间距',
        },
        openColors: {
          title: '打开颜色',
          subtitle: '浏览并管理颜色设计令牌',
        },
        openTypography: {
          title: '打开字体',
          subtitle: '浏览并管理字体设计令牌',
        },
        openSpacing: {
          title: '打开间距',
          subtitle: '浏览并管理间距设计令牌',
        },
        manage: {
          title: '管理 Core Framework',
          subtitle: '导入、重新导入或移除 Core Framework 预设',
        },
      },
      visualComponents: {
        open: {
          title: '打开可视化组件…',
          subtitle: '打开可视化组件进行编辑',
        },
        create: {
          title: '新建可视化组件…',
          subtitle: '向站点添加新的可复用可视化组件',
          argLabel: '组件名称',
          argPlaceholder: '例如：HeroSection',
        },
        exitMode: {
          title: '退出可视化组件模式',
          subtitle: '返回页面画布',
        },
        componentTag: '可视化组件',
      },
      plugins: {
        install: {
          title: '安装插件…',
          subtitle: '上传并安装插件包',
        },
      },
      users: {
        invite: {
          title: '邀请用户…',
          subtitle: '创建新的管理员用户并发送邀请',
        },
        newRole: {
          title: '新建角色…',
          subtitle: '定义带自定义权限的新角色',
        },
      },
      preview: {
        toggle: {
          title: '切换预览',
          subtitle: '在编辑和预览模式之间切换',
        },
        modeSelect: {
          title: '切换到选择模式',
          subtitle: '使用指针选择和编辑图层',
        },
        modePan: {
          title: '切换到平移模式',
          subtitle: '使用抓手工具平移画布',
        },
        zoomIn: {
          title: '放大',
          subtitle: '提高画布缩放比例',
        },
        zoomOut: {
          title: '缩小',
          subtitle: '降低画布缩放比例',
        },
        zoomReset: {
          title: '缩放重置为 100%',
          subtitle: '将画布重置为 1:1 缩放',
        },
      },
      ai: {
        open: {
          title: '打开 AI 助手',
          subtitle: '打开 AI 助手面板',
        },
        ask: {
          title: '询问 AI…',
          subtitle: '向 AI 助手发送提示词',
          argLabel: '询问任何内容…',
          argPlaceholder: '例如：添加一个蓝色背景的 Hero 区块',
        },
      },
      importHtml: {
        importHtml: {
          title: '导入 HTML',
          subtitle: '解析 HTML 并作为页面节点插入',
        },
      },
      fragments: {
        insertFragment: {
          title: '从文件插入片段…',
          subtitle: '插入包含样式、令牌和媒体的区块、页面或组件',
        },
      },
      siteImport: {
        importSite: {
          title: '导入站点',
          subtitle: '从文件、文件夹或 .zip 压缩包导入页面或 CMS 包',
        },
      },
      siteExport: {
        exportSite: {
          title: '导出站点',
          subtitle: '下载完整或部分站点包——页面、媒体、文件夹、重定向',
        },
      },
      branches: {
        switch: {
          title: '切换分支…',
          subtitle: '打开分支切换器',
        },
        create: {
          title: '创建分支…',
          subtitle: '将当前分支派生为私有副本',
        },
        switchMain: {
          title: '切换到 main',
          subtitle: '返回线上站点',
        },
        manage: {
          title: '管理分支…',
          subtitle: '重命名或删除分支',
        },
      },
    },
  },
}
