// Buff Tracker: lists the permanent buffs collected this match while Extra Info (Alt) is held.
"use strict";

const DEBUG = false;
const TAG = "[BuffTracker]";
const GROUPS = [
    {
        title: "#CitadelCategoryWeapon",
        cssClass: "Weapon",
        stats: [
            "#MODIFIER_VALUE_WEAPON_POWER_label",
            "#MODIFIER_VALUE_FIRE_RATE_label",
            "#MODIFIER_VALUE_AMMO_CLIP_SIZE_PERCENT_label"
        ]
    },
    {
        title: "#CitadelCategoryArmor",
        cssClass: "Vitality",
        stats: [
            "#MODIFIER_VALUE_HEALTH_MAX_label",
            "#MODIFIER_VALUE_BULLET_ARMOR_DAMAGE_RESIST_label",
            "#MODIFIER_VALUE_TECH_RESIST_label",
            "#MODIFIER_VALUE_MOVEMENT_SPEED_MAX_label"
        ]
    },
    {
        title: "#CitadelCategoryTech",
        cssClass: "Spirit",
        stats: [
            "#MODIFIER_VALUE_TECH_POWER_label",
            "#MODIFIER_VALUE_COOLDOWN_REDUCTION_PERCENTAGE_label",
            "#MODIFIER_VALUE_TECH_RANGE_PERCENT_label"
        ]
    }
];
const IGNORED = ["#MODIFIER_VALUE_TECH_RADIUS_PERCENT_label"];
const lastSeen = new Map();
const totals = new Map();
const GAP = 8;
let lastMargin = "";
let inHideout = null;

$.Msg(TAG + " loaded");

function debug(message) {
    if (DEBUG) {
        $.Msg(TAG + " " + message);
    }
}

function findRoot() {
    let panel = $.GetContextPanel();
    while (panel.GetParent()) {
        panel = panel.GetParent();
    }
    return panel;
}

function clean(text) {
    return text.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
}

function parseBuff(text) {
    const match = /^\+([\d.,]+)\s*(%|m)?\s+(.+)$/.exec(text);
    if (!match) {
        return null;
    }
    return {
        value: parseFloat(match[1].replace(",", ".")),
        unit: match[2] || "",
        name: match[3]
    };
}

function isIgnored(name) {
    return IGNORED.some(key => $.Localize(key) === name);
}

function addBuff(buff) {
    const entry = totals.get(buff.name) || { count: 0, sum: 0, unit: buff.unit };
    entry.count += 1;
    entry.sum += buff.value;
    totals.set(buff.name, entry);
}

function formatRow(name, entry) {
    const sum = Math.round(entry.sum * 100) / 100;
    return name + " ×" + entry.count + " (+" + sum + entry.unit + ")";
}

function addLabel(list, classes, text) {
    const label = $.CreatePanel("Label", list, "");
    for (const cssClass of classes) {
        label.AddClass(cssClass);
    }
    label.text = text;
}

function render() {
    const list = $.GetContextPanel().FindChildTraverse("BuffTrackerList");
    if (!list) {
        return;
    }
    list.RemoveAndDeleteChildren();
    const shown = new Set();
    for (const group of GROUPS) {
        const names = group.stats.map(key => $.Localize(key)).filter(name => totals.has(name));
        if (names.length === 0) {
            continue;
        }
        addLabel(list, ["BuffGroupTitle", group.cssClass], $.Localize(group.title));
        for (const name of names) {
            addLabel(list, ["BuffRow"], formatRow(name, totals.get(name)));
            shown.add(name);
        }
    }
    const others = Array.from(totals.keys()).filter(name => !shown.has(name));
    if (others.length > 0) {
        addLabel(list, ["BuffGroupTitle"], "Other");
        for (const name of others) {
            addLabel(list, ["BuffRow"], formatRow(name, totals.get(name)));
        }
    }
}

function isValid(n) {
    return Number.isFinite(n) && Math.abs(n) < 100000;
}

function statsTop(statList) {
    let top = statList.actuallayoutheight;
    for (const column of statList.Children()) {
        for (const row of column.Children()) {
            const y = column.actualyoffset + row.actualyoffset;
            if (row.actuallayoutheight > 0 && isValid(y)) {
                top = Math.min(top, y);
            }
        }
    }
    return statList.actualyoffset + top;
}

function updatePosition() {
    const context = $.GetContextPanel();
    const tracker = context.FindChildTraverse("BuffTracker");
    const statList = context.FindChildTraverse("StatList");
    if (!tracker || !statList) {
        return;
    }
    const scale = statList.actualuiscale_y;
    const top = statsTop(statList);
    const height = tracker.GetParent().actuallayoutheight;
    if (!(scale > 0) || !isValid(top) || !isValid(height)) {
        return;
    }
    const margin = Math.round((height - top) / scale + GAP) + "px";
    if (margin !== lastMargin) {
        tracker.style.marginBottom = margin;
        lastMargin = margin;
    }
}

function isInHideout(root) {
    const panels = [root, root.FindChildTraverse("Hud")];
    return panels.some(panel => panel && (panel.BHasClass("connectedToHideout") || panel.BHasClass("InHideout")));
}

function checkMatchChange(root) {
    const now = isInHideout(root);
    if (inHideout !== null && now !== inHideout) {
        totals.clear();
        render();
        debug("reset: " + (now ? "entered hideout" : "left hideout"));
    }
    inHideout = now;
}

function scan() {
    updatePosition();
    const root = findRoot();
    checkMatchChange(root);
    const messages = root.FindChildTraverse("ModifierMessages");
    if (messages) {
        const containers = messages.Children();
        for (let i = 0; i < containers.length; i++) {
            const container = containers[i];
            const label = container.FindChildTraverse("MessageLabel");
            const text = label ? clean(label.text) : "";
            const showing = container.BHasClass("ShowingModifierMessage");
            const prev = lastSeen.get(container) || { showing: false, text: "" };
            lastSeen.set(container, { showing: showing, text: text });
            if (!showing || (prev.showing && prev.text === text)) {
                continue;
            }
            const isBuff = container.BHasClass("IsBuff");
            const noAbilityImage = container.BHasClass("NoAbilityImage");
            const buff = isBuff && noAbilityImage ? parseBuff(text) : null;
            const counted = buff !== null && !isIgnored(buff.name);
            if (counted) {
                addBuff(buff);
                render();
            }
            debug("#" + i + " " + (counted ? "counted" : "ignored") + ": " + text + " [buff: " + isBuff + ", noAbilityImage: " + noAbilityImage + "]");
        }
    }
    $.Schedule(0.1, scan);
}

scan();