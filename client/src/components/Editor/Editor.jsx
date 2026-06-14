import React from 'react';
import MonacoEditor from '@monaco-editor/react';
import { useStore } from '../../store';

export default function Editor({ onEditorMount }) {
  const { code, activeLanguage, theme } = useStore();

  // Map editor values to our custom earthy themes
  const editorTheme = theme === 'dark' ? 'earthy-dark' : 'earthy-light';

  // Map code language to Monaco editor supported languages
  const getMonacoLanguage = (lang) => {
    switch (lang) {
      case 'javascript':
        return 'javascript';
      case 'python':
        return 'python';
      case 'java':
        return 'java';
      case 'cpp':
        return 'cpp';
      default:
        return 'javascript';
    }
  };

  const handleEditorWillMount = (monaco) => {
    // 1. Earthy Dark Theme configuration
    monaco.editor.defineTheme('earthy-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: 'A9B388', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'C08261', fontStyle: 'bold' },
        { token: 'string', foreground: '8F9E7B' },
        { token: 'number', foreground: 'C08261' },
        { token: 'regexp', foreground: 'C08261' },
        { token: 'type', foreground: 'A9B388' },
        { token: 'class', foreground: 'A9B388' },
        { token: 'function', foreground: 'C08261' },
      ],
      colors: {
        'editor.background': '#161914', // earthy-dark
        'editor.foreground': '#E5E0D8', // earthy-ivory
        'editorLineNumber.foreground': '#5F6F52', // earthy-moss
        'editor.lineHighlightBackground': '#22261E', // earthy-shadow
        'editor.selectionBackground': '#5F6F5240',
        'editorCursor.foreground': '#C08261', // earthy-clay
      }
    });

    // 2. Earthy Light Theme configuration
    monaco.editor.defineTheme('earthy-light', {
      base: 'vs',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '5F6F52', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'C08261', fontStyle: 'bold' },
        { token: 'string', foreground: 'A9B388' },
        { token: 'number', foreground: 'C08261' },
        { token: 'regexp', foreground: 'C08261' },
        { token: 'type', foreground: '5F6F52' },
        { token: 'class', foreground: '5F6F52' },
        { token: 'function', foreground: 'C08261' },
      ],
      colors: {
        'editor.background': '#FAF7F2', // earthy-linen
        'editor.foreground': '#2C2520', // earthy-bark
        'editorLineNumber.foreground': '#A9B388', // earthy-sage
        'editor.lineHighlightBackground': '#E2DDD5', // earthy-sand
        'editor.selectionBackground': '#5F6F5220',
        'editorCursor.foreground': '#C08261', // earthy-clay
      }
    });
  };

  const handleEditorMount = (editor, monaco) => {
    // Ensure themes are registered
    handleEditorWillMount(monaco);
    if (onEditorMount) {
      onEditorMount(editor, monaco);
    }
  };

  const editorOptions = {
    fontSize: 14,
    fontFamily: "'Fira Code', Consolas, 'Courier New', monospace",
    fontLigatures: true,
    minimap: { enabled: false },
    automaticLayout: true,
    scrollBeyondLastLine: false,
    cursorBlinking: 'smooth',
    tabSize: 2,
    insertSpaces: true,
    wordWrap: 'on',
    lineHeight: 20,
    padding: { top: 12, bottom: 12 },
    scrollbar: {
      verticalScrollbarSize: 8,
      horizontalScrollbarSize: 8,
    },
    hideCursorInOverviewRuler: true,
    overviewRulerBorder: false,
    renderLineHighlight: 'all',
  };

  return (
    <div className="h-full w-full bg-[#FAF7F2] dark:bg-[#161914]">
      <MonacoEditor
        height="100%"
        width="100%"
        language={getMonacoLanguage(activeLanguage)}
        value={code}
        theme={editorTheme}
        options={editorOptions}
        beforeMount={handleEditorWillMount}
        onMount={handleEditorMount}
        loading={
          <div className="flex h-full w-full items-center justify-center bg-[#FAF7F2] text-[#2C2520] dark:bg-[#161914] dark:text-[#E5E0D8]">
            <div className="flex flex-col items-center gap-3">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#5F6F52] border-t-transparent dark:border-[#A9B388]" />
              <span className="text-xs font-semibold uppercase tracking-wider">Loading IDE Environment...</span>
            </div>
          </div>
        }
      />
    </div>
  );
}
