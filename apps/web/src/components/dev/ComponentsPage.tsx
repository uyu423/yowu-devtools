import { useState, type ReactNode } from 'react';
import {
  Copy,
  Crop,
  Download,
  Maximize2,
  Pencil,
  Play,
  Search,
  Square,
  Star,
  Trash2,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ActionBar } from '@/components/common/ActionBar';
import { CodeView } from '@/components/common/CodeView';
import { EditorPanel } from '@/components/common/EditorPanel';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { GenerateButton } from '@/components/common/GenerateButton';
import { GeneratedList } from '@/components/common/GeneratedList';
import { HistoryDrawer, HistoryRow } from '@/components/common/HistoryDrawer';
import { IssueList } from '@/components/common/IssueList';
import { KeyField } from '@/components/common/KeyField';
import { KeyValueEditor } from '@/components/common/KeyValueEditor';
import { KeyValueTable } from '@/components/common/KeyValueTable';
import { Notice } from '@/components/common/Notice';
import { Panel } from '@/components/common/Panel';
import { PlainText } from '@/components/common/PlainText';
import { PresetDialog } from '@/components/common/PresetDialog';
import { RequestBar } from '@/components/common/RequestBar';
import { ResultPanel } from '@/components/common/ResultPanel';
import { RunButton } from '@/components/common/RunButton';
import { ShareModal } from '@/components/common/ShareModal';
import { ToolHeader } from '@/components/common/ToolHeader';
import { CropOverlay } from '@/components/studio/CropOverlay';
import { CropSettings } from '@/components/studio/CropSettings';
import { FileNameFields } from '@/components/studio/FileNameFields';
import { MediaPanel } from '@/components/studio/MediaPanel';
import { PictureFrame } from '@/components/studio/PictureFrame';
import { PipelineStep } from '@/components/studio/PipelineStep';
import { ResizeSettings } from '@/components/studio/ResizeSettings';
import { StudioPanel } from '@/components/studio/StudioPanel';
import { Badge } from '@/components/ui/Badge';
import { BetaBadge } from '@/components/ui/BetaBadge';
import { Button } from '@/components/ui/Button';
import { Checkbox, CheckboxWithLabel } from '@/components/ui/Checkbox';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { CopyButton } from '@/components/ui/CopyButton';
import { Dialog } from '@/components/ui/Dialog';
import { Disclosure } from '@/components/ui/Disclosure';
import { Drawer } from '@/components/ui/Drawer';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field } from '@/components/ui/Field';
import { HelpTip } from '@/components/ui/HelpTip';
import { IconButton } from '@/components/ui/IconButton';
import { Input, Textarea } from '@/components/ui/Input';
import { Menu } from '@/components/ui/Menu';
import { MethodBadge } from '@/components/ui/MethodBadge';
import { NumberField } from '@/components/ui/NumberField';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { RadioGroup } from '@/components/ui/RadioGroup';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Select } from '@/components/ui/Select';
import { Slider } from '@/components/ui/Slider';
import { Spinner } from '@/components/ui/Spinner';
import { Switch } from '@/components/ui/Switch';
import { Tabs } from '@/components/ui/Tabs';
import { Tooltip } from '@/components/ui/Tooltip';
import { useI18n } from '@/hooks/useI18nHooks';
import {
  COMMON_HEADERS,
  createKeyValueItem,
  HTTP_METHODS,
} from '@/lib/http/editableRequest';

/*
 * Shows the shared components in all states, for review and screenshots. Only
 * `pnpm dev:web` has it, at /dev/components/. Users never see it, so its sample
 * texts are not in src/i18n.
 */

const LONG = 'Restablecer la configuración de todas las solicitudes guardadas';
const VARIANTS = ['primary', 'secondary', 'ghost', 'danger'] as const;
const TONES = ['neutral', 'info', 'success', 'warning', 'danger'] as const;
const FRUITS = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry, sold out', disabled: true },
  { value: 'long', label: LONG },
];
const PRESETS = [
  { id: '1', name: 'Staging' },
  { id: '2', name: LONG },
];

const PICTURE_SIZE = { width: 800, height: 400 };
const PICTURE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400"><rect width="400" height="400" fill="teal"/><rect x="400" width="400" height="400" fill="orange"/></svg>'
)}`;
const TURNED = { rotation: 90, flipHorizontal: false, flipVertical: false } as const;

/** Overlays, also opened by the address: /dev/components/?open=dialog */
const OVERLAYS = [
  'dialog',
  'long-dialog',
  'confirm',
  'drawer',
  'left-drawer',
  'presets',
  'no-presets',
  'history',
  'share-secrets',
] as const;

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-3 border-t border-line pt-4">
    <h2 className="text-sm font-semibold text-foreground">{title}</h2>
    {children}
  </section>
);
const Row = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-wrap items-center gap-3">{children}</div>
);

export function ComponentsPage() {
  const { t } = useI18n();
  const [params] = useSearchParams();
  const [overlay, setOverlay] = useState(params.get('open'));
  const [fruit, setFruit] = useState('apple');
  const [mode, setMode] = useState('encode');
  const [view, setView] = useState('body');
  const [isChecked, setIsChecked] = useState(true);
  const [text, setText] = useState('{"name": "value"}');
  const [term, setTerm] = useState('');
  const [key, setKey] = useState('secret');
  const [isRemembered, setIsRemembered] = useState(false);
  const [count, setCount] = useState(3);
  const [pairs, setPairs] = useState(() => [
    createKeyValueItem('Accept', 'application/json'),
    createKeyValueItem('X-Off', '1', false),
  ]);
  const [area, setArea] = useState({ x: 200, y: 100, width: 300, height: 200 });
  const [ratio, setRatio] = useState<'free' | '1:1' | '16:9'>('free');
  const [resize, setResize] = useState({
    resizeWidth: 800,
    resizeHeight: 400,
    resizeLockAspect: true,
    resizeMode: 'contain' as 'contain' | 'cover' | 'stretch',
  });
  const [isStepOn, setIsStepOn] = useState(true);
  const close = () => setOverlay(null);
  const say = (message: string) => () => void toast.success(message);

  const footer = (
    <>
      <Button onClick={close}>Cancel</Button>
      <Button variant="primary" onClick={close}>
        Save
      </Button>
    </>
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
      <ToolHeader
        title="Shared components"
        description="Only in development. Hover, and press Tab for the focus."
        beta
        onReset={say('Reset')}
        onShare={say('Shared')}
      />

      <Section title="Button">
        {VARIANTS.map((variant) => (
          <Row key={variant}>
            <Button variant={variant}>{variant}</Button>
            <Button variant={variant} icon={Play}>
              Icon
            </Button>
            <Button variant={variant} size="sm" icon={Square}>
              Small
            </Button>
            <Button variant={variant} icon={Play} isLoading>
              Loading
            </Button>
            <Button variant={variant} icon={Play} disabled>
              Disabled
            </Button>
          </Row>
        ))}
        <div className="w-48">
          <Button icon={Trash2}>{LONG}</Button>
        </div>
      </Section>

      <Section title="IconButton, CopyButton, Menu">
        <Row>
          <IconButton icon={Search} label="Search" />
          <IconButton icon={Star} label="Remove from favourites" isFilled />
          <IconButton icon={Trash2} label="Delete" size="sm" />
          <IconButton icon={Trash2} label="Delete, disabled" disabled />
          <CopyButton value="copied" />
          <CopyButton value="copied" size="sm" label="Copy, small" />
          <CopyButton value="" label="Copy, no value" />
          <CopyButton value="copied" label="Copy URL" hasText />
          <Menu
            label="Send to"
            hasText
            items={[
              { label: 'Request A', onSelect: say('A') },
              { label: 'Request B', onSelect: say('B') },
            ]}
          />
          <Menu
            label="More actions"
            items={[
              { label: 'Edit', icon: Pencil, onSelect: say('Edit') },
              { label: 'Duplicate', icon: Copy, onSelect: say('Duplicate'), disabled: true },
              { label: 'Delete', icon: Trash2, onSelect: say('Delete'), isDanger: true },
            ]}
          />
          <Menu label="Menu, disabled" items={[]} disabled />
        </Row>
      </Section>

      <Section title="Field, Input, Textarea, Select">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" hint="Hint below the control">
            <Input placeholder="Placeholder" />
          </Field>
          <Field label="URL" error="The URL has no host. Add one, for example https://example.com.">
            <Input defaultValue="https://" />
          </Field>
          <Field label="Small, with help" help="Explanation behind the help button">
            <Input size="sm" defaultValue="Value" />
          </Field>
          <Field label="Disabled">
            <Input disabled defaultValue="Value" />
          </Field>
          <Field label="Read-only">
            <Input readOnly defaultValue="Value" />
          </Field>
          <Field label="Textarea" error="Too short">
            <Textarea rows={3} defaultValue="Text" />
          </Field>
          <Field label="Select in a field">
            <Select value={fruit} onChange={setFruit} options={FRUITS} size="md" />
          </Field>
          <Field label="Select, invalid" error="Choose another one">
            <Select value={fruit} onChange={setFruit} options={FRUITS} size="md" />
          </Field>
        </div>
        <Row>
          <Select label="Fruit" value={fruit} onChange={setFruit} options={FRUITS} />
          <Select
            label="Nothing chosen"
            placeholder="Choose"
            value=""
            onChange={setFruit}
            options={FRUITS}
          />
          <Select
            label="Disabled"
            value={fruit}
            onChange={setFruit}
            options={FRUITS}
            disabled
          />
        </Row>
      </Section>

      <Section title="SegmentedControl, Tabs">
        <Row>
          <SegmentedControl
            label="Mode"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'encode', label: 'Encode' },
              { value: 'decode', label: 'Decode' },
              { value: 'none', label: 'Disabled', disabled: true },
            ]}
          />
          <SegmentedControl
            label="Mode, small"
            size="sm"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'encode', label: 'Encode', icon: <Crop aria-hidden className="size-4" /> },
              { value: 'decode', label: LONG },
            ]}
          />
        </Row>
        <Tabs
          label="Response"
          value={view}
          onChange={setView}
          tabs={[
            { value: 'body', label: 'Body' },
            { value: 'headers', label: 'Headers', count: 12 },
            { value: 'long', label: LONG },
          ]}
          actions={<IconButton icon={Download} label="Download" size="sm" />}
          panelClassName="p-3 text-sm text-foreground"
        >
          Content of {view}
        </Tabs>
      </Section>

      <Section title="Checkbox, RadioGroup, Switch">
        <Row>
          <Switch label="Step" checked={isStepOn} onChange={setIsStepOn} />
          <Switch
            label="With help"
            help="Explanation"
            checked={!isStepOn}
            onChange={(checked) => setIsStepOn(!checked)}
          />
          <Switch
            label="Without visible label"
            isLabelHidden
            checked={isStepOn}
            onChange={setIsStepOn}
          />
          <Switch label="Disabled" checked disabled onChange={setIsStepOn} />
          <Switch label={LONG} checked={false} disabled onChange={setIsStepOn} />
        </Row>
        <Row>
          <CheckboxWithLabel label="Option" checked={isChecked} onChange={setIsChecked} />
          <CheckboxWithLabel
            label="With help"
            help="Explanation"
            checked={!isChecked}
            onChange={(checked) => setIsChecked(!checked)}
          />
          <CheckboxWithLabel label="Loading" checked isLoading onChange={setIsChecked} />
          <CheckboxWithLabel label="Disabled" checked disabled onChange={setIsChecked} />
          <Checkbox aria-label="Without text" checked={isChecked} onChange={setIsChecked} />
        </Row>
        <RadioGroup
          label="Fruit"
          help="Explanation of the group"
          value={fruit}
          onChange={setFruit}
          options={FRUITS.map((option, index) =>
            index ? option : { ...option, help: 'Explanation of the option' }
          )}
        />
        <RadioGroup
          label="All disabled"
          value={fruit}
          onChange={setFruit}
          options={FRUITS.slice(0, 2)}
          disabled
        />
      </Section>

      <Section title="Badge, Tooltip, HelpTip">
        <Row>
          {TONES.map((tone) => (
            <Badge key={tone} tone={tone}>
              {tone}
            </Badge>
          ))}
          {['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD'].map((method) => (
            <MethodBadge key={method} method={method} />
          ))}
          <BetaBadge />
          <Tooltip content="Short extra text">
            <Button size="sm">Tooltip</Button>
          </Tooltip>
          <HelpTip content="Opens by click, focus and hover" />
        </Row>
      </Section>

      <Section title="Empty, loading, error">
        <EmptyState icon={Search} action={<Button size="sm">Example</Button>}>
          Enter a text to see its result.
        </EmptyState>
        <Spinner />
        <Spinner label="Converting the file" />
        <ProgressBar label="Export" value={0} />
        <ProgressBar label="Export" value={42} />
        <ProgressBar label="Export" value={100} />
        <ErrorBanner message="The JSON is not valid." />
        <ErrorBanner
          message="The request failed."
          details="Check the address and try again."
          technicalDetails="TypeError: Failed to fetch"
        />
        <Notice tone="info" title="Note">
          Something to know.
        </Notice>
        <Notice title="Warning">The result is out of date.</Notice>
        <Notice tone="danger">The key is part of the link.</Notice>
        <IssueList title="Warnings" issues={[{ id: '1', text: 'Line 3: duplicate key' }]} />
        <IssueList
          title="Errors"
          issues={Array.from({ length: 22 }, (_, index) => ({
            id: String(index),
            text: `Line ${index + 1}: ${index ? 'duplicate key' : 'no value'}`,
            isError: index === 0,
          }))}
        />
      </Section>

      <Section title="Disclosure">
        <Disclosure title="Closed" summary={<Badge>3</Badge>}>
          Content
        </Disclosure>
        <Disclosure
          title="Open"
          headingLevel={3}
          defaultOpen
          actions={<IconButton icon={Trash2} label="Clear" size="sm" className="mr-2" />}
          contentClassName="text-sm text-foreground"
        >
          Content
        </Disclosure>
      </Section>

      <Section title="StudioPanel, PipelineStep, CropSettings, ResizeSettings, FileNameFields">
        <div className="max-w-96">
          <StudioPanel
            stepCount={isStepOn ? 2 : 1}
            onReset={say('Reset')}
            onOpenPresets={say('Presets')}
            footer={
              <Button variant="primary" icon={Play} className="w-full">
                Export
              </Button>
            }
          >
            <PipelineStep
              number={1}
              icon={Crop}
              title="Crop"
              isEnabled={isStepOn}
              onToggle={setIsStepOn}
            >
              <CropSettings
                ratios={['free', '1:1', '16:9']}
                ratio={ratio}
                area={area}
                source={PICTURE_SIZE}
                onChange={(change) => {
                  if (change.ratio) setRatio(change.ratio);
                  if (change.area) setArea(change.area);
                }}
              />
            </PipelineStep>
            <PipelineStep number={2} icon={Maximize2} title="Resize">
              <ResizeSettings
                settings={resize}
                onChange={(change) => setResize({ ...resize, ...change })}
                source={PICTURE_SIZE}
                max={{ width: 7680, height: 4320 }}
                presets={[{ label: '720p', width: 1280, height: 720 }]}
              />
              <FileNameFields
                suffix={text}
                onSuffixChange={setText}
                fileName={`photo${text}.png`}
              />
            </PipelineStep>
          </StudioPanel>
        </div>
      </Section>

      <Section title="MediaPanel, PictureFrame, CropOverlay">
        <div className="grid gap-4 md:grid-cols-2">
          <MediaPanel
            accept="image/*"
            dropText="Drop an image here"
            hints={['PNG or JPEG', LONG]}
            replaceText="Drop to replace"
            file={null}
            onFile={(file) => toast.success(file.name)}
          >
            {null}
          </MediaPanel>
          <MediaPanel
            accept="image/*"
            dropText="Drop an image here"
            hints={[]}
            replaceText="Drop to replace"
            file={{ name: 'photo.png', details: '800 × 400, 12 KB' }}
            onFile={(file) => toast.success(file.name)}
          >
            <PictureFrame orientation={isChecked ? TURNED : undefined}>
              <img src={PICTURE} alt="Sample" />
              <CropOverlay
                area={area}
                source={PICTURE_SIZE}
                orientation={isChecked ? TURNED : undefined}
                onChange={setArea}
              />
            </PictureFrame>
          </MediaPanel>
        </div>
        <Slider
          label="Position"
          min={0}
          max={60}
          value={count}
          onChange={setCount}
        />
        <Slider label="Position, disabled" min={0} max={60} value={20} onChange={setCount} disabled />
      </Section>

      <Section title="Panel">
        <Panel>Without a header</Panel>
        <Panel
          title="Parameters"
          help="Explanation"
          summary={<Badge>2</Badge>}
          actions={
            <>
              <Button size="sm" icon={Download} className="my-0.5">
                Download
              </Button>
              <CopyButton value="copied" size="sm" label="Copy parameters" />
            </>
          }
        >
          Content
        </Panel>
      </Section>

      <Section title="EditorPanel, ActionBar, ResultPanel">
        <EditorPanel
          title="Input"
          titleTooltip="Explanation"
          value={text}
          onChange={setText}
          className="h-32"
          file={{ onLoad: setText, accept: '.json,.txt' }}
          actions={<Button size="sm">Example</Button>}
        />
        <EditorPanel title="Invalid input" status="error" value="{" className="h-24" />
        <EditorPanel title="Resizable" resizable value={text} onChange={setText} />
        <ActionBar
          actions={
            <>
              <Button>Second</Button>
              <Button variant="primary">First</Button>
            </>
          }
        >
          <CheckboxWithLabel label="Option" checked={isChecked} onChange={setIsChecked} />
        </ActionBar>
        <ResultPanel
          title="Result"
          value={text}
          copyMessage="Copied"
          download={{ fileName: 'result.json' }}
          className="h-32"
        />
        <ResultPanel
          title="Out of date"
          value={text}
          copyMessage="Copied"
          isProcessing
          disabled
          className="h-24"
        />
      </Section>

      <Section title="RequestBar, RunButton">
        <RequestBar
          methods={HTTP_METHODS}
          method="GET"
          onMethodChange={(method) => toast.success(method)}
          value={text}
          onChange={setText}
          error={isChecked ? 'The address is not valid.' : undefined}
          action={
            <RunButton
              label="Send"
              icon={Play}
              isRunning={!isChecked}
              onRun={() => setIsChecked(false)}
              onStop={() => setIsChecked(true)}
            />
          }
        />
      </Section>

      <Section title="CodeView, PlainText">
        <div className="h-24">
          <CodeView label="JSON" text={text} />
        </div>
        <div className="h-24">
          <PlainText label="Text" text={text} />
        </div>
      </Section>

      <Section title="KeyValueEditor, KeyValueTable">
        <KeyValueEditor
          items={pairs}
          onChange={setPairs}
          createItem={createKeyValueItem}
          keySuggestions={COMMON_HEADERS}
          limit={{ count: 4, message: 'At most 4 rows' }}
        />
        <Panel title="Headers" contentClassName="p-0">
          <KeyValueTable
            label="Headers"
            rows={[
              { key: 'Accept', value: '*/*' },
              { key: 'Location', value: 'https://example.com/users', note: 'Note' },
              { key: 'X-Filter', value: '{"id": 1}' },
              { key: 'X-Empty', value: '' },
              { key: 'X-Broken', value: '%zz', warning: 'The value cannot be decoded.' },
            ]}
            formatRow={({ key, value }) => `${key}: ${value}`}
          />
        </Panel>
      </Section>

      <Section title="KeyField, NumberField, GenerateButton, GeneratedList">
        <div className="grid gap-4 sm:grid-cols-2">
          <KeyField
            label="Secret key"
            help="Explanation"
            value={key}
            onChange={setKey}
            memory={{ isRemembered, setRemembered: setIsRemembered, isLegacy: false }}
            actions={<CopyButton value={key} label="Copy key" />}
          />
          <KeyField
            label="Secret key or public key"
            isMultiline
            value={key}
            onChange={setKey}
            error="The key is not valid"
            memory={{ isRemembered, setRemembered: setIsRemembered, isLegacy: true }}
          />
          <NumberField
            label="Count"
            hint="Between 1 and 20"
            min={1}
            max={20}
            value={count}
            onChange={setCount}
          />
          <NumberField
            label="Timeout (sec)"
            hasDecimals
            min={0.1}
            max={60}
            value={2.5}
            onChange={(seconds) => toast.success(seconds)}
            error="Longer than the test"
          />
        </div>
        <Row>
          <GenerateButton onClick={say('Generated')}>Generate</GenerateButton>
        </Row>
        <GeneratedList
          title="Result"
          help="Explanation"
          items={Array.from({ length: count }, (_, index) => ({
            value: `value-${index + 1}`,
            badge: { text: 'Strong', tone: 'success' },
          }))}
          copyMessage="Copied"
          copyAllMessage="Copied all"
        />
      </Section>

      <Section title="Dialog, ConfirmDialog, Drawer, PresetDialog, HistoryDrawer">
        <Row>
          {OVERLAYS.map((name) => (
            <Button key={name} onClick={() => setOverlay(name)}>
              {name}
            </Button>
          ))}
        </Row>
      </Section>

      <Dialog
        isOpen={overlay === 'dialog'}
        onClose={close}
        title="Dialog"
        description="Description under the title"
        footer={footer}
      >
        <Field label="Name">
          <Input />
        </Field>
      </Dialog>
      <Dialog
        isOpen={overlay === 'long-dialog'}
        onClose={close}
        title={LONG}
        size="lg"
        footer={footer}
      >
        {Array.from({ length: 40 }, (_, index) => (
          <p key={index}>Line {index + 1}</p>
        ))}
      </Dialog>
      <ConfirmDialog
        isOpen={overlay === 'confirm'}
        title="Delete all presets?"
        message="This deletes 3 presets. It cannot be undone."
        confirmLabel="Delete all"
        onCancel={close}
        onConfirm={close}
      />
      <Drawer
        isOpen={overlay === 'drawer' || overlay === 'left-drawer'}
        side={overlay === 'left-drawer' ? 'left' : 'right'}
        onClose={close}
        title="Drawer"
      >
        Content
      </Drawer>
      <PresetDialog
        isOpen={overlay === 'presets' || overlay === 'no-presets'}
        onClose={close}
        title="Presets"
        presets={overlay === 'presets' ? PRESETS : []}
        renderPreset={(preset) => preset.name}
        onSelect={(preset) => toast.success(preset.name)}
        onRemovePreset={close}
        onClearAll={close}
        onExport={say('Exported')}
        onImport={async () => ({ success: true, count: 1 })}
        t={t}
      >
        <Field label="Name of the preset">
          <Input />
        </Field>
      </PresetDialog>
      <HistoryDrawer
        isOpen={overlay === 'history'}
        onToggle={() => setOverlay(overlay === 'history' ? null : 'history')}
        title="History"
        count={2}
        showLabel="Show history"
        hideLabel="Hide history"
        searchLabel="Search history"
        searchTerm={term}
        onSearchChange={setTerm}
        clear={{
          label: 'Clear all',
          question: 'Clear the history?',
          warning: 'This deletes 2 requests.',
          onConfirm: close,
        }}
      >
        <ul>
          {['GET', 'DELETE'].map((method) => (
            <HistoryRow
              key={method}
              onSelect={close}
              actions={<IconButton icon={Trash2} label="Delete" size="sm" />}
            >
              <MethodBadge method={method} /> https://example.com/users
            </HistoryRow>
          ))}
        </ul>
      </HistoryDrawer>
      <ShareModal
        isOpen={overlay === 'share-secrets'}
        onClose={close}
        onConfirm={close}
        toolName="API Tester"
        includedFields={['method', 'url', 'headers']}
        secrets={[
          { name: 'Authorization', kind: 'header' },
          { name: 'a_very_long_name_of_a_parameter_with_an_access_token', kind: 'parameter' },
          { name: 'URL', kind: 'credentials' },
        ]}
      />
    </div>
  );
}
