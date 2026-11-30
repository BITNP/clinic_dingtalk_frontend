<template>
  <span v-if="inline" class="markdown-body" v-html="rendered"></span>
  <div v-else class="markdown-body" v-html="rendered"></div>
</template>

<script setup lang="ts">
import DOMPurify from 'dompurify'
import MarkdownIt from 'markdown-it'
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    source: string
    inline?: boolean
  }>(),
  { inline: false }
)

const markdown = new MarkdownIt({
  html: false,
  linkify: true,
  breaks: true
})

const rendered = computed(() =>
  DOMPurify.sanitize(
    props.inline ? markdown.renderInline(props.source || '') : markdown.render(props.source || '')
  )
)
</script>

<style scoped>
/*
 * vux.css ships the reset `* { margin: 0; padding: 0 }`. It also removes the
 * browser defaults that markdown depends on, so list markers were drawn
 * outside the zero-padding content box (clipped at the screen edge on phones)
 * and headings, paragraphs, quotes, code and tables collapsed together.
 * Restore a compact typographic scale inside rendered markdown only.
 */
.markdown-body {
  word-break: break-word;
}

.markdown-body :deep(img) {
  max-width: 100%;
  height: auto;
}

.markdown-body :deep(p) {
  margin: 0.5em 0;
}

.markdown-body :deep(h1),
.markdown-body :deep(h2),
.markdown-body :deep(h3),
.markdown-body :deep(h4),
.markdown-body :deep(h5),
.markdown-body :deep(h6) {
  margin: 0.8em 0 0.4em;
  font-weight: 600;
  line-height: 1.3;
}

.markdown-body :deep(h1) {
  font-size: 1.4em;
}

.markdown-body :deep(h2) {
  font-size: 1.25em;
}

.markdown-body :deep(h3) {
  font-size: 1.12em;
}

.markdown-body :deep(h4),
.markdown-body :deep(h5),
.markdown-body :deep(h6) {
  font-size: 1em;
}

.markdown-body :deep(ul),
.markdown-body :deep(ol) {
  margin: 0.5em 0;
  padding-left: 1.6em;
  list-style-position: outside;
}

.markdown-body :deep(ul) {
  list-style-type: disc;
}

.markdown-body :deep(ol) {
  list-style-type: decimal;
}

.markdown-body :deep(ul ul) {
  list-style-type: circle;
}

.markdown-body :deep(ul ul ul) {
  list-style-type: square;
}

.markdown-body :deep(li) {
  margin: 0.25em 0;
}

.markdown-body :deep(li > p) {
  margin: 0.25em 0;
}

.markdown-body :deep(li ul),
.markdown-body :deep(li ol) {
  margin: 0.25em 0;
}

.markdown-body :deep(blockquote) {
  margin: 0.6em 0;
  padding: 0.1em 0.8em;
  border-left: 3px solid #d9d9d9;
  color: #666;
}

.markdown-body :deep(hr) {
  margin: 1em 0;
  border: 0;
  border-top: 1px solid #e5e5e5;
}

.markdown-body :deep(code) {
  padding: 0.1em 0.3em;
  border-radius: 3px;
  background: #f2f2f2;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.9em;
}

.markdown-body :deep(pre) {
  margin: 0.6em 0;
  padding: 0.6em 0.8em;
  overflow-x: auto;
  border-radius: 4px;
  background: #f6f6f6;
  -webkit-overflow-scrolling: touch;
}

.markdown-body :deep(pre code) {
  padding: 0;
  background: transparent;
  font-size: 0.85em;
  white-space: pre;
}

.markdown-body :deep(table) {
  display: block;
  max-width: 100%;
  margin: 0.6em 0;
  overflow-x: auto;
  border-collapse: collapse;
  font-size: 0.9em;
  -webkit-overflow-scrolling: touch;
}

.markdown-body :deep(th),
.markdown-body :deep(td) {
  padding: 4px 8px;
  border: 1px solid #e5e5e5;
}

.markdown-body :deep(th) {
  background: #f7f7f7;
  font-weight: 600;
}

.markdown-body :deep(a) {
  color: #576b95;
}

/* Keep rendered blocks flush with their container, including the two-line
 * clamped announcement briefs on the home screen. */
.markdown-body :deep(> :first-child) {
  margin-top: 0;
}

.markdown-body :deep(> :last-child) {
  margin-bottom: 0;
}
</style>
