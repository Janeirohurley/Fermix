import React, { useState } from "react";
import { Settings, Trash2, Plus } from "lucide-react";
import type { FormField, Option } from "./types/formTypes";

interface FieldOptionsEditorProps {
    field: FormField;
    onChange: (updatedField: FormField) => void;
    /**
     * Si fourni, on affiche un éditeur d'options pour chaque clé (valeur du champ parent).
     * La clé correspond à la valeur du champ dont dépend ce champ (ex: 'province_a').
     */
    dependentKeys?: string[];
}

const FieldOptionsEditor: React.FC<FieldOptionsEditorProps> = ({ field, onChange, dependentKeys }) => {
    const showOptions = ["select", "checkbox", "radio"].includes(field.type);

    // --- Comportement dépendant : options par clé ---
    const [activeKey, setActiveKey] = useState<string | null>(
        dependentKeys && dependentKeys.length > 0 ? dependentKeys[0] : null
    );

    if (!showOptions) return null;

    // Helper pour layout
    const updateLayout = (layout: "vertical" | "horizontal") => {
        onChange({ ...field, layout });
    };

    // --- Comportement classique : options simples ---
    const addOption = () => {
        const newOptions: Option[] = [
            ...(field.options || []),
            {
                label: `Option ${(field.options?.length || 0) + 1}`,
                value: `option_${(field.options?.length || 0) + 1}`,
            },
        ];
        onChange({ ...field, options: newOptions });
    };

    const updateOption = (index: number, newLabel: string) => {
        if (!field.options) return;
        const updated = [...field.options];
        updated[index] = {
            ...updated[index],
            label: newLabel,
            value: newLabel.toLowerCase().replace(/\s+/g, "_"),
        };
        onChange({ ...field, options: updated });
    };

    const removeOption = (index: number) => {
        if (!field.options) return;
        const filtered = field.options.filter((_, i) => i !== index);
        onChange({ ...field, options: filtered });
    };


    const getOptionsForKey = (key: string): Option[] => {
        return (field.dependentOptions && field.dependentOptions[key]) || [];
    };

    const setOptionsForKey = (key: string, opts: Option[]) => {
        const newMap = { ...(field.dependentOptions || {}) } as Record<string, Option[]>;
        newMap[key] = opts;
        onChange({ ...field, dependentOptions: newMap });
    };

    const addOptionForKey = (key: string) => {
        const opts = getOptionsForKey(key);
        const newOpt = {
            label: `Option ${opts.length + 1}`,
            value: `option_${opts.length + 1}`,
        } as Option;
        setOptionsForKey(key, [...opts, newOpt]);
    };

    const updateOptionForKey = (key: string, index: number, newLabel: string) => {
        const opts = getOptionsForKey(key);
        const updated = [...opts];
        updated[index] = { ...updated[index], label: newLabel, value: newLabel.toLowerCase().replace(/\s+/g, "_") };
        setOptionsForKey(key, updated);
    };

    const removeOptionForKey = (key: string, index: number) => {
        const opts = getOptionsForKey(key);
        const filtered = opts.filter((_, i) => i !== index);
        setOptionsForKey(key, filtered);
    };

    // Calcul du compteur d'options affiché
    const totalOptionsCount = dependentKeys
        ? dependentKeys.reduce((acc, k) => acc + getOptionsForKey(k).length, 0)
        : (field.options || []).length;

    return (
        <div className="p-3 bg-gray-900 rounded-md space-y-2">
            {/* En-tête */}
            <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-medium text-gray-300 flex items-center gap-1.5">
                    <Settings className="w-3.5 h-3.5" />
                    Options
                </label>
                <span className="text-xs text-gray-400 bg-gray-800 px-2 py-0.5 rounded-full">
                    {totalOptionsCount} option(s)
                </span>
            </div>

            {/* Direction d'affichage pour checkbox/radio */}
            {(field.type === "checkbox" || field.type === "radio") && (
                <div className="mb-3">
                    <label className="block text-xs font-medium text-gray-300 mb-2">
                        Direction d'affichage
                    </label>
                    <div className="flex gap-4">
                        {["vertical", "horizontal"].map((layout) => (
                            <label key={layout} className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="radio"
                                    name={`layout-${field.id}`}
                                    checked={field.layout === layout || (!field.layout && layout === "vertical")}
                                    onChange={() => updateLayout(layout as "vertical" | "horizontal")}
                                    className="w-4 h-4 text-blue-500 border-gray-600 bg-gray-700"
                                />
                                <span className="text-xs text-gray-300 capitalize">{layout}</span>
                            </label>
                        ))}
                    </div>
                </div>
            )}

            {/* Si dependentKeys fournis : affichage par clé */}
            {dependentKeys && dependentKeys.length > 0 ? (
                <div className="space-y-3">
                    {/* Tabs / boutons pour chaque clé */}
                    <div className="flex gap-2 flex-wrap">
                        {dependentKeys.map((k) => (
                            <button
                                key={k}
                                type="button"
                                onClick={() => setActiveKey(k)}
                                className={`px-2 py-0.5 text-xs rounded-md ${activeKey === k ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-300'}`}>
                                {k}
                            </button>
                        ))}
                    </div>

                    {/* Editor pour la clé active */}
                    {activeKey && (
                        <div>
                            {(getOptionsForKey(activeKey) || []).map((option, i) => (
                                <div key={i} className="flex items-center gap-2 group/option">
                                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                                    <input
                                        type="text"
                                        value={option.label}
                                        onChange={(e) => updateOptionForKey(activeKey, i, e.target.value)}
                                        className="flex-1 px-2 py-1.5 bg-gray-700 border border-gray-600 rounded-md text-sm text-gray-100 focus:ring-1 focus:ring-blue-500"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => removeOptionForKey(activeKey, i)}
                                        className="p-1 text-red-400 hover:text-red-300 opacity-0 group-hover/option:opacity-100"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            ))}

                            <button
                                onClick={() => addOptionForKey(activeKey)}
                                type="button"
                                className="mt-2 flex items-center gap-1.5 text-blue-400 text-xs hover:text-blue-300"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                Ajouter une option pour "{activeKey}"
                            </button>
                        </div>
                    )}
                </div>
            ) : (
                /* Comportement original si pas de dependentKeys */
                <>
                    {(field.options || []).map((option, i) => (
                        <div key={i} className="flex items-center gap-2 group/option">
                            <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                            <input
                                type="text"
                                value={option.label}
                                onChange={(e) => updateOption(i, e.target.value)}
                                className="flex-1 px-2 py-1.5 bg-gray-700 border border-gray-600 rounded-md text-sm text-gray-100 focus:ring-1 focus:ring-blue-500"
                            />
                            <button
                                type="button"
                                onClick={() => removeOption(i)}
                                className="p-1 text-red-400 hover:text-red-300 opacity-0 group-hover/option:opacity-100"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    ))}

                        <button
                            onClick={addOption}
                            type="button"
                            className="mt-2 flex items-center gap-1.5 text-blue-400 text-xs hover:text-blue-300"
                        >
                            <Plus className="w-3.5 h-3.5" />
                            Ajouter une option
                        </button>
                </>
            )}
        </div>
    );
};

export default FieldOptionsEditor;
