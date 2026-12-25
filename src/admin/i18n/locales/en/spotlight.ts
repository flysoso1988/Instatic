export const enSpotlight = {
  spotlight: {
    dialog: {
      label: 'Command palette',
    },
    input: {
      rootPlaceholder: 'Type a command or search…',
      scopePlaceholder: 'Type to search…',
      searchCommands: 'Search commands',
      enterArg: 'Enter {label}',
      valueFallback: 'value',
    },
    confirm: {
      announcement: 'Press Enter again to confirm',
      rowPrompt: 'Press ↵ again to confirm',
      rowAria: '{title} — Press Enter again to confirm',
    },
    footer: {
      navigate: 'Navigate',
      run: 'Run',
      enter: 'Enter',
      back: 'Back',
      close: 'Close',
      next: 'Next',
      cancel: 'Cancel',
      backEmptyKey: '⌫ empty',
    },
    results: {
      listboxLabel: 'Command results',
      argListLabel: 'Argument collection',
      argPlaceholder: 'Enter value…',
      noOptions: 'No options match "{query}"',
      noResults: 'No results for "{query}"',
      noCommands: 'No commands available',
      groupCount: '{count} items',
      scopeBreadcrumb: 'Scope: {scopes}',
    },
    groups: {
      navigation: 'Navigation',
      editor: 'Editor',
      pages: 'Pages',
      content: 'Content',
      data: 'Data',
      media: 'Media',
      visualComponents: 'Visual Components',
      framework: 'Framework',
      plugins: 'Plugins',
      users: 'Users',
      account: 'Account',
      settings: 'Settings',
      preview: 'Preview',
      branches: 'Branches',
      ai: 'AI Assistant',
      help: 'Help',
      recent: 'Recent',
      results: 'Results',
    },
    help: {
      scopes: {
        global: 'Global',
        editor: 'Editor',
        canvas: 'Canvas & Layers',
        panels: 'Panels',
      },
    },
    keybindings: {
      openSpotlight: 'Open Command Spotlight',
    },
    providers: {
      pages: 'Pages',
      content: 'Content',
      data: 'Data',
      media: 'Media',
      branches: 'Branches',
      pluginPages: 'Plugin pages',
      siteFiles: 'Site files',
      branchSwitchTo: 'Switch to {name}',
      branchFrom: 'Branch from {id}',
      branchLiveSite: 'The live site',
    },
    scopes: {
      editor: {
        title: 'Editor',
        placeholder: 'Search editor commands…',
      },
      pages: {
        title: 'Switch to page',
        placeholder: 'Search pages…',
      },
      breakpoints: {
        title: 'Switch viewport',
        placeholder: 'Search viewports…',
      },
      visualComponents: {
        title: 'Open Visual Component',
        placeholder: 'Search Visual Components…',
      },
      content: {
        title: 'Open content document',
        placeholder: 'Search content…',
        commands: {
          newDocument: {
            title: 'New content document…',
            subtitle: 'Create a new untitled document in the current collection',
          },
          createCollection: {
            title: 'Create collection…',
            subtitle: 'Add a new content collection',
          },
          openMedia: {
            title: 'Open Media picker…',
            subtitle: 'Browse and insert media assets',
          },
        },
      },
      data: {
        title: 'Open table',
        placeholder: 'Search tables…',
        commands: {
          newTable: {
            title: 'New table…',
            subtitle: 'Create a new data table',
          },
          newField: {
            title: 'New field in current table…',
            subtitle: 'Add a field to the currently open table',
          },
        },
      },
      media: {
        title: 'Open file',
        placeholder: 'Search media files…',
        commands: {
          uploadFile: {
            title: 'Upload file…',
            subtitle: 'Upload a new image, video, or document',
          },
          newFolder: {
            title: 'New folder…',
            subtitle: 'Create a new folder in the media library',
            argLabel: 'Folder name',
            argPlaceholder: 'My folder',
          },
        },
      },
      plugins: {
        title: 'Open plugin',
        placeholder: 'Search plugins…',
        commands: {
          install: {
            title: 'Install plugin…',
            subtitle: 'Upload a plugin package (.zip)',
          },
          runCommand: {
            title: 'Run plugin command…',
            subtitle: 'Browse and execute registered plugin commands',
          },
        },
      },
      users: {
        title: 'Open user',
        placeholder: 'Search users…',
      },
      settings: {
        title: 'Settings',
        placeholder: 'Search settings sections…',
        commands: {
          general: {
            title: 'General',
            subtitle: 'Site name, description, and general settings',
          },
          publishing: {
            title: 'Publishing',
            subtitle: 'Configure publishing and deployment settings',
          },
          preferences: {
            title: 'Preferences',
            subtitle: 'Editor preferences and auto-save settings',
          },
          shortcuts: {
            title: 'Keyboard Shortcuts',
            subtitle: 'View and customize keyboard shortcuts',
          },
        },
      },
      help: {
        title: 'Keyboard shortcuts',
        placeholder: 'Search shortcuts…',
      },
      codeEditor: {
        title: 'Open file in code editor',
        placeholder: 'Search site files…',
      },
      pluginCommands: {
        title: 'Run plugin command',
        placeholder: 'Search plugin commands…',
      },
    },
    commands: {
      navigation: {
        goToSite: {
          title: 'Go to Site editor',
          subtitle: 'Open the visual editor',
        },
        goToContent: {
          title: 'Go to Content',
          subtitle: 'Manage content documents',
        },
        goToData: {
          title: 'Go to Data',
          subtitle: 'Manage structured data tables',
        },
        goToMedia: {
          title: 'Go to Media',
          subtitle: 'Manage uploaded media files',
        },
        goToPlugins: {
          title: 'Go to Plugins',
          subtitle: 'Manage installed plugins',
        },
        goToAi: {
          title: 'Go to AI settings',
          subtitle: 'Manage providers, defaults, connections, and usage',
        },
        goToEmail: {
          title: 'Go to Email',
          subtitle: 'Manage connectors, the sender, templates, and delivery activity',
        },
        goToUsers: {
          title: 'Go to Users',
          subtitle: 'Manage users and roles',
        },
        goToAccount: {
          title: 'Go to Account',
          subtitle: 'Manage your profile and security',
        },
      },
      account: {
        profile: {
          title: 'Edit profile',
          subtitle: 'Update your name, email, and avatar',
        },
        signOut: {
          title: 'Sign out',
          subtitle: 'End your current session',
        },
      },
      editor: {
        publish: {
          title: 'Publish',
          subtitle: 'Publish the current draft to production',
        },
        undo: {
          title: 'Undo',
          subtitle: 'Undo the last change',
        },
        redo: {
          title: 'Redo',
          subtitle: 'Redo the last undone change',
        },
      },
      layers: {
        duplicate: {
          title: 'Duplicate layer',
          subtitle: 'Duplicate the selected layer',
        },
        delete: {
          title: 'Delete layer',
          subtitle: 'Remove the selected layer from the page',
        },
        copy: {
          title: 'Copy layer',
          subtitle: 'Copy the selected layer to the clipboard',
        },
        cut: {
          title: 'Cut layer',
          subtitle: 'Cut the selected layer to the clipboard',
        },
        paste: {
          title: 'Paste layer',
          subtitle: 'Paste from the clipboard into the selected layer',
        },
        rename: {
          title: 'Rename layer…',
          subtitle: 'Give the selected layer a custom label',
          argLabel: 'Layer label',
          argPlaceholder: 'e.g. Hero Section',
        },
        toggleLock: {
          title: 'Toggle layer lock',
          subtitle: 'Lock or unlock the selected layer',
        },
        toggleVisibility: {
          title: 'Toggle layer visibility',
          subtitle: 'Hide or show the selected layer',
        },
        wrapInContainer: {
          title: 'Wrap layer in container',
          subtitle: 'Wrap the selected layer in a new container',
        },
        moveUp: {
          title: 'Move layer up',
          subtitle: 'Move the selected layer one position up',
        },
        moveDown: {
          title: 'Move layer down',
          subtitle: 'Move the selected layer one position down',
        },
        selectParent: {
          title: 'Select parent layer',
          subtitle: 'Move selection to the parent of the current layer',
        },
        selectFirstChild: {
          title: 'Select first child layer',
          subtitle: 'Move selection to the first child of the current layer',
        },
      },
      panels: {
        toggleExplorer: {
          title: 'Toggle Explorer panel',
          subtitle: 'Show or hide the Explorer (Layers / Pages / Media) panel',
        },
        showLayers: {
          title: 'Show Layers',
          subtitle: 'Open the Explorer panel on the Layers (DOM tree) tab',
        },
        showSite: {
          title: 'Show Site',
          subtitle: 'Open the Explorer panel on the Site (pages / templates / components) tab',
        },
        showCode: {
          title: 'Show Code',
          subtitle: 'Open the Explorer panel on the Code (stylesheets / scripts) tab',
        },
        toggleSelectors: {
          title: 'Toggle Selectors panel',
          subtitle: 'Show or hide the CSS selectors panel',
        },
        toggleFramework: {
          title: 'Toggle Framework panel',
          subtitle: 'Show or hide the design-token framework panel (colors, type, space)',
        },
        showMedia: {
          title: 'Show Media',
          subtitle: 'Open the Explorer panel on the Media (asset library) tab',
        },
        toggleDependencies: {
          title: 'Toggle Dependencies panel',
          subtitle: 'Show or hide the site dependencies panel',
        },
        toggleAgent: {
          title: 'Toggle AI Assistant panel',
          subtitle: 'Show or hide the AI assistant panel',
        },
        toggleProperties: {
          title: 'Toggle Properties panel',
          subtitle: 'Show or hide the properties panel',
        },
        toggleCodeEditor: {
          title: 'Toggle Code editor panel',
          subtitle: 'Show or hide the floating code editor',
        },
        cycleFocus: {
          title: 'Cycle panel focus',
          subtitle: 'Move keyboard focus between canvas, layers, and properties',
        },
      },
      settings: {
        open: {
          title: 'Open Settings',
          subtitle: 'General, Shortcuts, Publishing, Preferences',
        },
        openPreferences: {
          title: 'Open Settings → Preferences',
          subtitle: 'Editor preferences and auto-save settings',
        },
        openPublishing: {
          title: 'Open Settings → Publishing',
          subtitle: 'Configure publishing and deployment settings',
        },
        togglePreference: 'Toggle: {label}',
        setPreference: 'Set: {label}…',
      },
      help: {
        shortcuts: {
          title: 'Show keyboard shortcuts',
          subtitle: 'Browse all keyboard shortcuts',
        },
        documentation: {
          title: 'Open documentation',
          subtitle: 'View the Instatic docs',
        },
        reportIssue: {
          title: 'Report an issue',
          subtitle: 'Open GitHub Issues to report a bug or request a feature',
        },
        about: {
          title: 'About Instatic',
          subtitle: 'Version information and license',
        },
        copyEnvInfo: {
          title: 'Copy environment info',
          subtitle: 'Copy browser, OS, and version info for bug reports',
        },
      },
      pages: {
        switchPage: {
          title: 'Switch to page…',
          subtitle: 'Navigate to a different page',
        },
        newPage: {
          title: 'New page…',
          subtitle: 'Create a new page in the current site',
          argLabel: 'Page title',
          argPlaceholder: 'e.g. About Us',
        },
        renamePage: {
          title: 'Rename current page…',
          subtitle: 'Change the title of the active page',
          argLabel: 'New title',
          argPlaceholder: 'e.g. About Us',
        },
        duplicatePage: {
          title: 'Duplicate current page…',
          subtitle: 'Create a copy of the active page',
          argLabel: 'Copy title',
          argPlaceholder: 'e.g. About Us (copy)',
        },
        deletePage: {
          title: 'Delete current page',
          subtitle: 'Permanently remove the active page',
        },
      },
      breakpoints: {
        switch: {
          title: 'Switch viewport…',
          subtitle: 'Change the active canvas viewport',
        },
      },
      content: {
        newDocument: {
          title: 'New content document…',
          subtitle: 'Create a new blog post, article, or content entry',
        },
        newCollection: {
          title: 'New content collection…',
          subtitle: 'Create a new collection (group of documents)',
        },
      },
      media: {
        upload: {
          title: 'Upload media…',
          subtitle: 'Upload images, videos, or other files',
        },
        newFolder: {
          title: 'New media folder…',
          subtitle: 'Create a folder to organize uploaded files',
        },
      },
      data: {
        newTable: {
          title: 'New data table…',
          subtitle: 'Create a new structured-data table',
        },
      },
      framework: {
        open: {
          title: 'Open Framework panel',
          subtitle: 'Design tokens overview — colors, typography, spacing',
        },
        openColors: {
          title: 'Open Colors',
          subtitle: 'Browse and manage color design tokens',
        },
        openTypography: {
          title: 'Open Typography',
          subtitle: 'Browse and manage typography design tokens',
        },
        openSpacing: {
          title: 'Open Spacing',
          subtitle: 'Browse and manage spacing design tokens',
        },
        manage: {
          title: 'Manage Core Framework',
          subtitle: 'Import, re-import, or remove the Core Framework preset',
        },
      },
      visualComponents: {
        open: {
          title: 'Open Visual Component…',
          subtitle: 'Open a Visual Component for editing',
        },
        create: {
          title: 'New Visual Component…',
          subtitle: 'Add a new reusable Visual Component to the site',
          argLabel: 'Component name',
          argPlaceholder: 'e.g. HeroSection',
        },
        exitMode: {
          title: 'Exit Visual Component mode',
          subtitle: 'Return to the page canvas',
        },
        componentTag: 'Visual Component',
      },
      plugins: {
        install: {
          title: 'Install plugin…',
          subtitle: 'Upload and install a plugin package',
        },
      },
      users: {
        invite: {
          title: 'Invite user…',
          subtitle: 'Create a new admin user and send an invite',
        },
        newRole: {
          title: 'New role…',
          subtitle: 'Define a new role with custom capabilities',
        },
      },
      preview: {
        toggle: {
          title: 'Toggle preview',
          subtitle: 'Switch between edit and preview mode',
        },
        modeSelect: {
          title: 'Switch to Select mode',
          subtitle: 'Use the pointer to select and edit layers',
        },
        modePan: {
          title: 'Switch to Pan mode',
          subtitle: 'Use the hand tool to pan the canvas',
        },
        zoomIn: {
          title: 'Zoom in',
          subtitle: 'Increase canvas zoom level',
        },
        zoomOut: {
          title: 'Zoom out',
          subtitle: 'Decrease canvas zoom level',
        },
        zoomReset: {
          title: 'Reset zoom to 100%',
          subtitle: 'Reset the canvas to 1:1 zoom',
        },
      },
      ai: {
        open: {
          title: 'Open AI Assistant',
          subtitle: 'Open the AI assistant panel',
        },
        ask: {
          title: 'Ask AI…',
          subtitle: 'Send a prompt to the AI assistant',
          argLabel: 'Ask anything…',
          argPlaceholder: 'e.g. Add a hero section with a blue background',
        },
      },
      importHtml: {
        importHtml: {
          title: 'Import HTML',
          subtitle: 'Parse HTML and insert as page nodes',
        },
      },
      fragments: {
        insertFragment: {
          title: 'Insert fragment from file…',
          subtitle: 'Insert a section, page or component with its styles, tokens and media',
        },
      },
      siteImport: {
        importSite: {
          title: 'Import Site',
          subtitle: 'Import pages or CMS bundles from files, folders, or .zip archives',
        },
      },
      siteExport: {
        exportSite: {
          title: 'Export Site',
          subtitle: 'Download a full or partial site bundle — pages, media, folders, redirects',
        },
      },
      branches: {
        switch: {
          title: 'Switch branch…',
          subtitle: 'Open the branch switcher',
        },
        create: {
          title: 'Create branch…',
          subtitle: 'Fork the current branch into a private copy',
        },
        switchMain: {
          title: 'Switch to main',
          subtitle: 'Back to the live site',
        },
        manage: {
          title: 'Manage branches…',
          subtitle: 'Rename or delete branches',
        },
      },
    },
  },
} as const
