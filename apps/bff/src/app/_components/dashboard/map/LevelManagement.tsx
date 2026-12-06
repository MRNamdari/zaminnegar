'use client';

import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  AreaFeature,
  type Level,
  useWorkspaceActions,
  useWorkspaceState,
} from '@/app/features/map-editor';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Layers2,
  Pencil,
  PencilOff,
} from 'lucide-react';
import { Action, Resource } from '@zaminnegar/api/permissions';
import { usePermissions } from '@/app/features/auth/hooks';

// --------------------------------------------------
// Constants
// --------------------------------------------------

const LEVEL_COLORS = {
  region: {
    icon: '--map-green',
    input: '--map-green-hover',
  },
  block: {
    icon: '--map-blue',
    input: '--map-blue-hover',
  },
  parcel: {
    icon: '--map-yellow',
    input: '--map-yellow-hover',
  },
} as const;

// --------------------------------------------------
// Types
// --------------------------------------------------

type FeatureModeChange = (event: {
  level: AreaFeature;
  mode: 'edit' | 'view';
}) => void;
type FeatureSelectionChange = (event: {
  level: AreaFeature;
  selected: boolean;
}) => void;

interface LevelProps {
  level: Level;
  selectedTab: boolean;
  onTabSelect: () => void;
  visible: boolean;
  onVisibilityToggle: () => void;
  colors: {
    icon: string;
    input: string;
  };
  label: string;
}

interface FeatureRowProps {
  editAllowed?: boolean;
  item: AreaFeature;
  editable: boolean;
  selected: boolean;
  colors: LevelProps['colors'];
  onModeChange: FeatureModeChange;
  onSelect: FeatureSelectionChange;
}

// --------------------------------------------------
// Main Component
// --------------------------------------------------

export default function LevelManagement() {
  const can = usePermissions()
  const { activeLevel, features, selectedFeatureId, editableFeatureIds } =
    useWorkspaceState();

  const actions = useWorkspaceActions();

  const [visibleLevels, setVisibleLevels] = useState<Record<Level, boolean>>({
    region: true,
    block: true,
    parcel: true,
  });
  const [selectedLayer, setSelectedLayer] = useState<Level>(activeLevel);
  const [isPanelOpen, setIsPanelOpen] = useState(true);

  useEffect(() => {
    const selectedFeature = features.features.find(
      (feature) => feature.id === selectedFeatureId,
    );
    if (selectedFeature?.properties.level === 'block') {
      setSelectedLayer('block');
    }
  }, [features.features, selectedFeatureId]);

  // ------------------------------------------------
  // Refs: latest values without changing callbacks
  // ------------------------------------------------

  const visibleLevelsRef = useRef(visibleLevels);
  const featuresRef = useRef(features);
  const actionsRef = useRef(actions);
  const editableFeatureIdsRef = useRef(editableFeatureIds);
  const selectedFeatureIdRef = useRef(selectedFeatureId);

  // Keep refs synchronized with the latest render.

  visibleLevelsRef.current = visibleLevels;
  featuresRef.current = features;
  actionsRef.current = actions;
  editableFeatureIdsRef.current = editableFeatureIds;
  selectedFeatureIdRef.current = selectedFeatureId;

  // ------------------------------------------------
  // Group features
  // ------------------------------------------------

  const { regions, blocks, parcels } = useMemo(() => {
    return features.features.reduce(
      (acc, feature) => {
        switch (feature.properties.level) {
          case 'region':
            acc.regions.push(feature);
            break;

          case 'block':
            acc.blocks.push(feature);
            break;

          case 'parcel':
            acc.parcels.push(feature);
            break;
        }

        return acc;
      },
      {
        regions: [] as AreaFeature[],
        blocks: [] as AreaFeature[],
        parcels: [] as AreaFeature[],
      },
    );
  }, [features]);

  // ------------------------------------------------
  // Visibility
  // ------------------------------------------------

  const handleVisibilityChange = useCallback(
    (level: Level, visible: boolean) => {
      const nextState = {
        ...visibleLevelsRef.current,
        [level]: visible,
      };

      // Update ref immediately to avoid stale state
      // if multiple events occur before another render.
      visibleLevelsRef.current = nextState;

      // Update local UI state.
      setVisibleLevels(nextState);

      // Calculate visible feature IDs.
      const visibleFeatureIds = new Set(
        featuresRef.current.features
          .filter((feature) => nextState[feature.properties.level])
          .map((feature) => feature.id),
      ) as ReadonlySet<string>;

      // Update workspace context outside the state updater.
      actionsRef.current.setVisibleFeatureIds(visibleFeatureIds);
    },
    [],
  );

  useEffect(() => {
    const visibleFeatureIds = new Set(
      features.features
        .filter((feature) => visibleLevels[feature.properties.level])
        .map((feature) => feature.id),
    );
    actionsRef.current.setVisibleFeatureIds(visibleFeatureIds);
  }, [features, visibleLevels]);

  // ------------------------------------------------
  // Feature editing
  // ------------------------------------------------

  const handleModeChange = useCallback<FeatureModeChange>(({ level, mode }) => {
    const current = editableFeatureIdsRef.current;

    if (mode === 'edit' && !current.has(level.id)) {
      actionsRef.current.setEditableFeatureIds(new Set([...current, level.id]));
    } else if (mode === 'view' && current.has(level.id)) {
      const next = new Set(current);
      next.delete(level.id);

      actionsRef.current.setEditableFeatureIds(next);
    }
  }, []);

  // ------------------------------------------------
  // Feature selection
  // ------------------------------------------------

  const handleSelectionChange = useCallback<FeatureSelectionChange>(
    ({ level, selected }) => {
      const current = selectedFeatureIdRef.current;

      if (selected && level.id !== current) {
        const selectionResult = actionsRef.current.selectFeature(level.id);
        if (selectionResult.isErr()) return;
        actionsRef.current.focusFeature(level.id);
      } else if (!selected && level.id === current) {
        actionsRef.current.clearSelection();
      }
    },
    [],
  );

  const { lifecycle } = useWorkspaceState();
  useEffect(() => {
    const { status } = lifecycle;
    switch (status) {
      case 'drawing':
      case 'editing':
        setIsPanelOpen(false);
        break;
      default:
        setIsPanelOpen(true);
    }
  }, [lifecycle.status, setIsPanelOpen]);
  // ------------------------------------------------
  // Render
  // ------------------------------------------------

  return (
    <aside className="flex gap-3 h-full max-h-full flex-col overflow-hidden pt-3 px-3">
      <div className="flex shrink-0 gap-2">
        <button
          type="button"
          aria-label={isPanelOpen ? 'بستن پنل لایه‌ها' : 'باز کردن پنل لایه‌ها'}
          aria-expanded={isPanelOpen}
          aria-controls="layer-management-content"
          onClick={() => setIsPanelOpen((open) => !open)}
          className="rounded-md p-1 flex items-center gap-3 w-full transition-colors hover:bg-background-hover cursor-pointer"
        >
          <Layers2 size={20} />
          <h3 className="text-medium font-semibold block">مدیریت لایه ها</h3>
        </button>
      </div>

      <div
        id="layer-management-content"
        aria-hidden={!isPanelOpen}
        inert={!isPanelOpen}
        className={`grid min-h-0 transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
          isPanelOpen
            ? 'grid-rows-[1fr] opacity-100'
            : 'pointer-events-none grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="max-h-[70vh] overflow-y-auto">
            <div
              role="group"
              aria-label="لایه‌های نقشه"
              className="flex items-start gap-1 select-none"
            >
              {can(Resource.region, Action.read) && (
                <Level
                  level="region"
                  selectedTab={selectedLayer === 'region'}
                  onTabSelect={() => setSelectedLayer('region')}
                  colors={LEVEL_COLORS.region}
                  label="مناطق"
                  onVisibilityToggle={() =>
                    handleVisibilityChange('region', !visibleLevels.region)
                  }
                  visible={visibleLevels.region}
                />
              )}
              {can(Resource.block, Action.read) && (
                <Level
                  level="block"
                  selectedTab={selectedLayer === 'block'}
                  onTabSelect={() => setSelectedLayer('block')}
                  colors={LEVEL_COLORS.block}
                  label="بلوک‌ها"
                  onVisibilityToggle={() =>
                    handleVisibilityChange('block', !visibleLevels.block)
                  }
                  visible={visibleLevels.block}
                />
              )}
              {can(Resource.parcel, Action.read) && (
                <Level
                  level="parcel"
                  selectedTab={selectedLayer === 'parcel'}
                  onTabSelect={() => setSelectedLayer('parcel')}
                  colors={LEVEL_COLORS.parcel}
                  label="قطعه‌ها"
                  onVisibilityToggle={() =>
                    handleVisibilityChange('parcel', !visibleLevels.parcel)
                  }
                  visible={visibleLevels.parcel}
                />
              )}
            </div>

            <div className="select-none">
              {(
                [
                  ['region', regions],
                  ['block', blocks],
                  ['parcel', parcels],
                ] as const
              ).map(([level, data]) => {
                const selectedTab = selectedLayer === level;
                const panelId = `layer-panel-${level}`;
                const isEditAllowed = can(Resource[level], Action.update);
                return (
                  <div
                    key={level}
                    id={panelId}
                    role="region"
                    aria-labelledby={`layer-tab-${level}`}
                    aria-hidden={!selectedTab}
                    inert={!selectedTab}
                    className={`grid overflow-hidden transition-[grid-template-rows,opacity,transform] duration-300 ease-in-out ${
                      selectedTab
                        ? 'grid-rows-[1fr] translate-y-0 opacity-100'
                        : 'pointer-events-none grid-rows-[0fr] -translate-y-1 opacity-0'
                    }`}
                  >
                    <div className="min-h-0 overflow-hidden">
                      <form className="flex flex-col gap-1 py-2 pr-1">
                        {data.map((item) => (
                          <FeatureRow
                            key={item.id}
                            item={item}
                            editAllowed={isEditAllowed}
                            editable={editableFeatureIds.has(item.id)}
                            selected={selectedFeatureId === item.id}
                            colors={LEVEL_COLORS[level]}
                            onModeChange={handleModeChange}
                            onSelect={handleSelectionChange}
                          />
                        ))}
                      </form>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}

// --------------------------------------------------
// Layer Component
// --------------------------------------------------

const Level = memo(function Layer(props: LevelProps) {
  const tabId = `layer-tab-${props.level}`;
  const panelId = `layer-panel-${props.level}`;

  return (
    <div className="flex min-w-0 flex-1 items-center gap-1">
      <button
        id={tabId}
        type="button"
        aria-pressed={props.selectedTab}
        aria-controls={panelId}
        onClick={props.onTabSelect}
        className={`flex cursor-pointer min-w-0 flex-1 items-center justify-center gap-1 rounded-lg px-2 py-2 text-xs font-medium transition-colors duration-200 ${
          props.selectedTab
            ? 'bg-background-hover font-semibold'
            : 'hover:bg-background-hover/60'
        }`}
        style={{ color: `var(${props.colors.icon})` }}
      >
        <span className="truncate">{props.label}</span>
        {props.selectedTab ? (
          <ChevronUp size={14} className="shrink-0" />
        ) : (
          <ChevronDown size={14} className="shrink-0" />
        )}
      </button>
    </div>
  );
});

// --------------------------------------------------
// Individual Feature Row
// --------------------------------------------------

const FeatureRow = memo(function FeatureRow({
  item,
  editable,
  editAllowed,
  selected,
  colors,
  onModeChange,
  onSelect,
}: FeatureRowProps) {
  return (
    <div className="flex items-center">
      <label className="w-full flex items-center cursor-pointer gap-3 text-sm font-medium select-none">
        <div className="relative">
          <input
            type="radio"
            name="selected"
            checked={selected}
            onChange={() => {}}
            onClick={() => {
              onSelect({
                level: item,
                selected: !selected,
              });
            }}
            style={
              {
                '--input': `var(${colors.input})`,
              } as React.CSSProperties
            }
            className="peer appearance-none w-5 h-5 border border-border-strong checked:border-0 rounded-sm cursor-pointer transition-colors duration-200 checked:bg-(--input)"
          />

          <Check
            size={16}
            className="peer-checked:block hidden absolute top-0.5 left-0.5 m-auto text-background"
          />
        </div>
        <span>{item.properties.name}</span>
      </label>
      {editAllowed && (
        <label className="relative min-w-fit shrink-0 rounded-full transition-colors hover:bg-background-hover p-2">
          <input
            name="mode"
            type="checkbox"
            title={
              editable
                ? 'برای غیرفعال کردن ویرایش کلیک کنید'
                : 'برای فعال کردن ویرایش کلیک کنید'
            }
            className="peer absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            checked={editable}
            onChange={(e) => {
              onModeChange({
                level: item,
                mode: e.target.checked ? 'edit' : 'view',
              });
            }}
          />
          <Pencil
            size={20}
            className="peer-not-checked:hidden text-border-strong"
          />
          <PencilOff
            size={20}
            className="peer-checked:hidden text-border-strong"
          />
        </label>
      )}
    </div>
  );
});
