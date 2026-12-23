import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Anchor,
  ArrowDown,
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  Hand,
  KeyRound,
  Link2,
  Power,
  RotateCcw,
  Square,
  Volume2,
} from 'lucide-react';
import { InputState } from '../game/StavEngine';
import { AutoGearMode, ControlMode, DriveMode, SteerStyle, ThrottleStyle } from '../game/types';

interface TouchControlsProps {
  touchEnabled: boolean;
  controlMode: ControlMode;
  throttleStyle: ThrottleStyle;
  steerStyle: SteerStyle;
  inVehicle: boolean;
  engineOn: boolean;
  autoGear: AutoGearMode;
  driveMode?: DriveMode;
  availableDriveModes?: DriveMode[];
  hasDifflock?: boolean;
  difflock?: boolean;
  implementLowered: boolean;
  implementActive: boolean;
  throttlePct: number;
  steerDeg: number;
  clutchActive?: boolean;
  leftBlinker?: boolean;
  rightBlinker?: boolean;
  hazardLights?: boolean;
  winchOwned?: boolean;
  inputState: InputState;
  onInteract: () => void;
  onEnterExit: () => void;
  onGearUp: () => void;
  onGearDown: () => void;
  onSetAutoGear: (mode: AutoGearMode) => void;
  onCycleDriveMode?: () => void;
  onToggleDifflock?: () => void;
  onIgnition: () => void;
  onIgnitionHold?: (holding: boolean) => void;
  onToggleLeftBlinker?: () => void;
  onToggleRightBlinker?: () => void;
  onToggleHazard?: () => void;
  onHonkHorn?: () => void;
  onActivateWinch?: () => void;
  onHitch: () => void;
  onLowerImplement: () => void;
  onToggleImplementActive: () => void;
  onToggleCamera: () => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  touchEnabled,
  controlMode,
  throttleStyle,
  steerStyle,
  inVehicle,
  engineOn,
  autoGear,
  driveMode = 'RWD',
  availableDriveModes = ['RWD'],
  hasDifflock = false,
  difflock = false,
  implementLowered,
  implementActive,
  throttlePct,
  steerDeg,
  clutchActive = false,
  leftBlinker = false,
  rightBlinker = false,
  hazardLights = false,
  winchOwned = false,
  inputState,
  onInteract,
  onEnterExit,
  onGearUp,
  onGearDown,
  onSetAutoGear,
  onCycleDriveMode,
  onToggleDifflock,
  onIgnition,
  onIgnitionHold,
  onToggleLeftBlinker,
  onToggleRightBlinker,
  onToggleHazard,
  onHonkHorn,
  onActivateWinch,
  onHitch,
  onLowerImplement,
  onToggleImplementActive,
  onToggleCamera,
}) => {
  const inputRef = useRef<InputState>(inputState);
  inputRef.current = inputState;

  const [joyOffset, setJoyOffset] = useState({ x: 0, y: 0 });
  const [steerUi, setSteerUi] = useState(0); // -1..1
  const [wheelAngleDeg, setWheelAngleDeg] = useState(0); // -135..135
  const [isWheelDragging, setIsWheelDragging] = useState(false);
  const [leverUi, setLeverUi] = useState(0); // -1..1

  const joyPointerId = useRef<number | null>(null);
  const joyOrigin = useRef<{ x: number; y: number } | null>(null);

  const lookPointerId = useRef<number | null>(null);
  const lookPrev = useRef<{ x: number; y: number } | null>(null);

  const steerPointerId = useRef<number | null>(null);
  const steerCenter = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const wheelPrevAngle = useRef<number | null>(null);
  const wheelAccDeg = useRef<number>(0);

  const leverPointerId = useRef<number | null>(null);
  const leverCenterY = useRef<number>(0);
  const startedHoldRef = useRef(false);

  const tryCapture = (el: HTMLElement, id: number) => {
    try {
      el.setPointerCapture(id);
    } catch {
      // ignore if unsupported
    }
  };

  // Reset analog controls ONLY when switching between walking and driving or steerStyle
  useEffect(() => {
    const inp = inputRef.current;
    inp.forward = false;
    inp.backward = false;
    inp.left = false;
    inp.right = false;
    inp.joyX = 0;
    inp.joyY = 0;
    inp.steerAxis = 0;
    joyPointerId.current = null;
    steerPointerId.current = null;
    setJoyOffset({ x: 0, y: 0 });
    setSteerUi(0);
    setWheelAngleDeg(0);
    setIsWheelDragging(false);
    wheelAccDeg.current = 0;
  }, [inVehicle, steerStyle]);

  // Left virtual thumbstick (on foot) — unified PointerEvents
  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (joyPointerId.current !== null) return;
    tryCapture(e.currentTarget, e.pointerId);
    joyPointerId.current = e.pointerId;
    const rect = e.currentTarget.getBoundingClientRect();
    joyOrigin.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId || !joyOrigin.current) return;
    const maxR = 44;
    const dx = Math.max(-maxR, Math.min(maxR, e.clientX - joyOrigin.current.x));
    const dy = Math.max(-maxR, Math.min(maxR, e.clientY - joyOrigin.current.y));
    setJoyOffset({ x: dx, y: dy });
    inputRef.current.joyX = dx / maxR;
    inputRef.current.joyY = -dy / maxR;
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    joyPointerId.current = null;
    joyOrigin.current = null;
    setJoyOffset({ x: 0, y: 0 });
    inputRef.current.joyX = 0;
    inputRef.current.joyY = 0;
  };

  // Universal camera look pad (on foot & in vehicle)
  const handleLookDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== null) return;
    tryCapture(e.currentTarget, e.pointerId);
    lookPointerId.current = e.pointerId;
    lookPrev.current = { x: e.clientX, y: e.clientY };
  };

  const handleLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId || !lookPrev.current) return;
    inputRef.current.lookDeltaX += e.clientX - lookPrev.current.x;
    inputRef.current.lookDeltaY += e.clientY - lookPrev.current.y;
    lookPrev.current = { x: e.clientX, y: e.clientY };
  };

  const handleLookUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId) return;
    lookPointerId.current = null;
    lookPrev.current = null;
  };

  // Interactive Round Steering Wheel (Кермо ±135°)
  const handleWheelDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (steerPointerId.current !== null) return;
    tryCapture(e.currentTarget, e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    steerCenter.current = { x: cx, y: cy };
    steerPointerId.current = e.pointerId;
    wheelPrevAngle.current = Math.atan2(e.clientY - cy, e.clientX - cx);
    setIsWheelDragging(true);
  };

  const handleWheelMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (steerPointerId.current !== e.pointerId) return;
    const { x: cx, y: cy } = steerCenter.current;
    const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
    if (dist > 16 && wheelPrevAngle.current !== null) {
      const ang = Math.atan2(e.clientY - cy, e.clientX - cx);
      let diff = ang - wheelPrevAngle.current;
      if (diff > Math.PI) diff -= Math.PI * 2;
      if (diff < -Math.PI) diff += Math.PI * 2;
      wheelPrevAngle.current = ang;
      wheelAccDeg.current = Math.max(-135, Math.min(135, wheelAccDeg.current + (diff * 180) / Math.PI));
    } else {
      // Fallback horizontal drag if near hub center
      const norm = Math.max(-1, Math.min(1, (e.clientX - cx) / 52));
      wheelAccDeg.current = norm * 135;
      wheelPrevAngle.current = Math.atan2(e.clientY - cy, e.clientX - cx);
    }
    const clampedDeg = Math.round(wheelAccDeg.current);
    setWheelAngleDeg(clampedDeg);
    inputRef.current.steerAxis = clampedDeg / 135;
  };

  const handleWheelUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (steerPointerId.current !== e.pointerId) return;
    steerPointerId.current = null;
    wheelPrevAngle.current = null;
    wheelAccDeg.current = 0;
    setWheelAngleDeg(0);
    setIsWheelDragging(false);
    inputRef.current.steerAxis = 0;
  };

  // Horizontal Steering Slider
  const updateSteerSlider = (clientX: number) => {
    const norm = Math.max(-1, Math.min(1, (clientX - steerCenter.current.x) / 68));
    setSteerUi(norm);
    inputRef.current.steerAxis = norm;
  };

  const handleSteerSliderDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (steerPointerId.current !== null) return;
    tryCapture(e.currentTarget, e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    steerCenter.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    steerPointerId.current = e.pointerId;
    updateSteerSlider(e.clientX);
  };

  const handleSteerSliderMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (steerPointerId.current !== e.pointerId) return;
    updateSteerSlider(e.clientX);
  };

  const handleSteerSliderUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (steerPointerId.current !== e.pointerId) return;
    steerPointerId.current = null;
    setSteerUi(0);
    inputRef.current.steerAxis = 0;
  };

  // Vertical Throttle Lever (-1..1, locks at speed or snaps to 0 near middle)
  const updateLeverFromY = (clientY: number) => {
    const maxSpan = 60;
    let val = Math.max(-1, Math.min(1, (leverCenterY.current - clientY) / maxSpan));
    if (Math.abs(val) < 0.12) val = 0;
    setLeverUi(val);
    inputRef.current.throttleLever = val;
  };

  const handleLeverDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (leverPointerId.current !== null) return;
    tryCapture(e.currentTarget, e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    leverCenterY.current = rect.top + rect.height / 2;
    leverPointerId.current = e.pointerId;
    updateLeverFromY(e.clientY);
  };

  const handleLeverMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (leverPointerId.current !== e.pointerId) return;
    updateLeverFromY(e.clientY);
  };

  const handleLeverUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (leverPointerId.current !== e.pointerId) return;
    leverPointerId.current = null;
  };

  const stopSliderThrottle = () => {
    setLeverUi(0);
    inputRef.current.throttleLever = 0;
  };

  const holdBtn = (field: 'forward' | 'backward' | 'left' | 'right' | 'sprint' | 'jump' | 'handbrake' | 'clutch') => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      tryCapture(e.currentTarget, e.pointerId);
      inputRef.current[field] = true;
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      inputRef.current[field] = false;
    },
    onPointerCancel: () => {
      inputRef.current[field] = false;
    },
    onLostPointerCapture: () => {
      inputRef.current[field] = false;
    },
  });

  const displayThrottlePct = Math.abs(leverUi) > 0.01 ? Math.round(leverUi * 100) : throttlePct;
  const shownWheelDeg = isWheelDragging ? wheelAngleDeg : steerDeg;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none select-none">
      {/* Universal Multi-touch Camera Look Zone (only when Android/Touch mode is active) */}
      {touchEnabled && (
        <div
          onPointerDown={handleLookDown}
          onPointerMove={handleLookMove}
          onPointerUp={handleLookUp}
          onPointerCancel={handleLookUp}
          onLostPointerCapture={handleLookUp}
          className="pointer-events-auto fixed inset-x-0 top-14 bottom-48 z-0 touch-none"
        />
      )}

      {/* LEFT SIDE */}
      {!inVehicle ? (
        touchEnabled ? (
          <div
            onPointerDown={handleJoyDown}
            onPointerMove={handleJoyMove}
            onPointerUp={handleJoyUp}
            onPointerCancel={handleJoyUp}
            onLostPointerCapture={handleJoyUp}
            className="pointer-events-auto fixed left-4 bottom-32 sm:bottom-24 z-10 w-26 h-26 sm:w-28 sm:h-28 rounded-full bg-stone-900/65 border-2 border-stone-500/60 flex items-center justify-center touch-none"
          >
            <div
              style={{ transform: `translate(${joyOffset.x}px, ${joyOffset.y}px)` }}
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-amber-400/85 border border-white/75 shadow-lg pointer-events-none"
            />
          </div>
        ) : null
      ) : steerStyle === 'wheel' ? (
        /* Interactive Circular Steering Wheel (Круглий руль) */
        <div
          onPointerDown={handleWheelDown}
          onPointerMove={handleWheelMove}
          onPointerUp={handleWheelUp}
          onPointerCancel={handleWheelUp}
          onLostPointerCapture={handleWheelUp}
          className="pointer-events-auto fixed left-4 bottom-32 sm:bottom-20 z-10 w-36 h-36 rounded-full flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
          aria-label="Кермо"
        >
          <div
            style={{ transform: `rotate(${shownWheelDeg}deg)` }}
            className="relative w-32 h-32 rounded-full border-[11px] border-stone-900 ring-2 ring-amber-400/80 bg-stone-950/40 shadow-2xl flex items-center justify-center pointer-events-none"
          >
            {/* Top center amber stripe */}
            <div className="absolute -top-[10px] left-1/2 -translate-x-1/2 w-3.5 h-3 rounded-sm bg-amber-400 shadow" />
            {/* Left & Right horizontal spokes */}
            <div className="absolute inset-x-1 top-1/2 -translate-y-1/2 h-2.5 bg-stone-700 rounded-full" />
            {/* Bottom vertical spoke */}
            <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-2.5 h-1/2 bg-stone-700 rounded-full" />
            {/* Center horn hub */}
            <div className="relative z-10 w-10 h-10 rounded-full bg-stone-800 border-2 border-stone-500 flex items-center justify-center shadow-inner">
              <div className="w-3 h-3 rounded-full bg-amber-400/90" />
            </div>
          </div>
          <span className="pointer-events-none absolute -bottom-3 px-1.5 py-0.5 rounded bg-stone-950/90 border border-stone-700 text-[10px] font-mono-tech font-bold text-amber-300">
            {shownWheelDeg > 0 ? `+${shownWheelDeg}°` : `${shownWheelDeg}°`}
          </span>
        </div>
      ) : steerStyle === 'buttons' ? (
        /* Crisp Left/Right Arrow Buttons */
        <div className="pointer-events-auto fixed left-4 bottom-32 sm:bottom-20 z-10 flex items-center gap-2.5">
          <button
            {...holdBtn('left')}
            className="w-16 h-16 rounded-xl bg-stone-950/85 border border-stone-600 active:bg-amber-600 active:text-stone-950 flex items-center justify-center text-stone-100 shadow-xl touch-none"
            aria-label="Поворот ліворуч"
          >
            <ArrowLeft className="w-8 h-8" />
          </button>
          <button
            {...holdBtn('right')}
            className="w-16 h-16 rounded-xl bg-stone-950/85 border border-stone-600 active:bg-amber-600 active:text-stone-950 flex items-center justify-center text-stone-100 shadow-xl touch-none"
            aria-label="Поворот праворуч"
          >
            <ArrowRight className="w-8 h-8" />
          </button>
        </div>
      ) : (
        /* Analog Touch Steering Slider */
        <div
          onPointerDown={handleSteerSliderDown}
          onPointerMove={handleSteerSliderMove}
          onPointerUp={handleSteerSliderUp}
          onPointerCancel={handleSteerSliderUp}
          onLostPointerCapture={handleSteerSliderUp}
          className="pointer-events-auto fixed left-4 bottom-32 sm:bottom-20 z-10 w-48 h-16 rounded-2xl bg-stone-950/85 border border-stone-600 flex items-center justify-between px-3 shadow-xl touch-none"
        >
          <span className="text-xs font-bold text-stone-400">◄</span>
          <div className="relative flex-1 mx-2 h-1.5 rounded-full bg-stone-800 flex items-center justify-center">
            <div
              style={{ transform: `translateX(${steerUi * 52}px) rotate(${steerUi * 65}deg)` }}
              className="w-11 h-11 rounded-full bg-stone-900 border-2 border-amber-400 flex items-center justify-center shadow-lg pointer-events-none"
            >
              <div className="w-5 h-5 rounded-full border-2 border-amber-300 flex items-center justify-center">
                <div className="w-3 h-0.5 bg-amber-300" />
              </div>
            </div>
          </div>
          <span className="text-xs font-bold text-stone-400">►</span>
        </div>
      )}

      {/* RIGHT SIDE */}
      {!inVehicle ? (
        touchEnabled ? (
          <div className="pointer-events-auto fixed right-5 bottom-16 z-10 flex flex-col items-end gap-2.5">
            <div className="flex gap-2.5">
              <button
                onClick={onEnterExit}
                className="w-14 h-14 rounded-xl bg-stone-900/85 border border-stone-600 active:bg-amber-600 flex flex-col items-center justify-center text-[10px] font-semibold text-white"
              >
                <RotateCcw className="w-5 h-5 mb-0.5 text-amber-400" />
                Сісти
              </button>
              <button
                onClick={onInteract}
                className="w-14 h-14 rounded-xl bg-amber-600/90 border border-amber-400 active:bg-amber-500 flex flex-col items-center justify-center text-[10px] font-bold text-stone-950"
              >
                <Hand className="w-5 h-5 mb-0.5" />
                Дія
              </button>
            </div>
            <div className="flex gap-2.5">
              <button
                {...holdBtn('sprint')}
                className="w-14 h-14 rounded-xl bg-stone-900/85 border border-stone-600 active:bg-sky-600 flex items-center justify-center text-xs font-semibold text-white touch-none"
              >
                Біг
              </button>
              <button
                {...holdBtn('jump')}
                className="w-14 h-14 rounded-xl bg-stone-900/85 border border-stone-600 active:bg-emerald-600 flex items-center justify-center text-xs font-semibold text-white touch-none"
              >
                Стриб
              </button>
            </div>
          </div>
        ) : null
      ) : throttleStyle === 'slider' ? (
        /* Vertical Drive / Тяга Lever + optional Simulator KPP strip & Clutch Pedal */
        <div className="pointer-events-auto fixed right-4 bottom-40 sm:bottom-48 z-10 flex items-end gap-3">
          {controlMode === 'simulator' && (
            <button
              {...holdBtn('clutch')}
              title="Педаль зчеплення [Ctrl]"
              className={`w-14 h-20 rounded-xl border-2 flex flex-col items-center justify-between py-2 shadow-xl transition-transform touch-none ${
                clutchActive
                  ? 'translate-y-1 bg-amber-600 border-amber-300 text-stone-950'
                  : 'bg-stone-900/95 border-stone-500 text-stone-100 hover:border-amber-400'
              }`}
            >
              <span className="text-[9px] font-bold tracking-tight uppercase">Зчепл</span>
              <div className="w-8 space-y-1">
                <div className={`h-1 rounded-full ${clutchActive ? 'bg-stone-900/70' : 'bg-stone-600'}`} />
                <div className={`h-1 rounded-full ${clutchActive ? 'bg-stone-900/70' : 'bg-stone-600'}`} />
                <div className={`h-1 rounded-full ${clutchActive ? 'bg-stone-900/70' : 'bg-stone-600'}`} />
              </div>
              <span className="text-[9px] font-mono-tech font-bold">{clutchActive ? 'ВИТИСН' : 'Ctrl'}</span>
            </button>
          )}
          <div className="flex flex-col items-end gap-2">
            {controlMode === 'simulator' && touchEnabled && (
              <div className="flex flex-wrap justify-end gap-1.5">
                <button onClick={onGearDown} className="px-2.5 h-10 rounded-lg bg-stone-900/90 border border-stone-600 active:bg-stone-700 text-xs font-bold text-white">
                  КПП -
                </button>
                <button onClick={onGearUp} className="px-2.5 h-10 rounded-lg bg-stone-900/90 border border-stone-600 active:bg-amber-600 text-xs font-bold text-amber-400">
                  КПП +
                </button>
              </div>
            )}
            {controlMode === 'arcade' && (
              <div className="flex flex-wrap justify-end items-center gap-1 rounded-lg bg-stone-950/90 border border-stone-700 p-1 shadow-lg">
                {(['R', 'N', 'D'] as AutoGearMode[]).map((m) => (
                  <button
                    key={m}
                    onClick={() => onSetAutoGear(m)}
                    className={`w-9 h-9 rounded font-mono-tech font-bold text-xs border transition-colors ${
                      autoGear === m
                        ? m === 'R'
                          ? 'bg-red-600 border-red-400 text-white'
                          : m === 'D'
                          ? 'bg-emerald-600 border-emerald-400 text-white'
                          : 'bg-amber-500 border-amber-300 text-stone-950'
                        : 'bg-stone-900 border-stone-700 text-stone-300'
                    }`}
                  >
                    {m}
                  </button>
                ))}
                {availableDriveModes.length > 1 && onCycleDriveMode && (
                  <button
                    onClick={onCycleDriveMode}
                    title="Перемкнути привід (Передній / Задній / 4×4) [X]"
                    className={`px-2 h-9 rounded font-mono-tech font-bold text-[10px] border ${
                      driveMode === '4x4'
                        ? 'bg-sky-600 border-sky-400 text-white'
                        : 'bg-stone-900 border-stone-600 text-sky-300'
                    }`}
                  >
                    {driveMode === '4x4' ? '4×4' : driveMode === 'FWD' ? 'FWD' : 'RWD'}
                  </button>
                )}
                {hasDifflock && onToggleDifflock && (
                  <button
                    onClick={onToggleDifflock}
                    title="Блокування диференціала [J]"
                    className={`px-2 h-9 rounded font-mono-tech font-bold text-[10px] border ${
                      difflock ? 'bg-amber-600 border-amber-300 text-stone-950' : 'bg-stone-900 border-stone-600 text-stone-300'
                    }`}
                  >
                    DIF
                  </button>
                )}
              </div>
            )}
            {touchEnabled && (
              <div className="flex flex-wrap justify-end gap-1.5">
                {onToggleLeftBlinker && (
                  <button
                    onClick={onToggleLeftBlinker}
                    className={`w-10 h-11 rounded-lg border font-bold text-xs ${
                      leftBlinker ? 'bg-amber-500 text-stone-950 border-amber-300' : 'bg-stone-950/90 border-stone-600 text-stone-300'
                    }`}
                  >
                    ◄
                  </button>
                )}
                {onToggleHazard && (
                  <button
                    onClick={onToggleHazard}
                    className={`w-10 h-11 rounded-lg border flex items-center justify-center ${
                      hazardLights ? 'bg-red-600 text-white border-red-400' : 'bg-stone-950/90 border-stone-600 text-stone-300'
                    }`}
                  >
                    <AlertTriangle className="w-4 h-4" />
                  </button>
                )}
                {onToggleRightBlinker && (
                  <button
                    onClick={onToggleRightBlinker}
                    className={`w-10 h-11 rounded-lg border font-bold text-xs ${
                      rightBlinker ? 'bg-amber-500 text-stone-950 border-amber-300' : 'bg-stone-950/90 border-stone-600 text-stone-300'
                    }`}
                  >
                    ►
                  </button>
                )}
                {onHonkHorn && (
                  <button
                    onClick={onHonkHorn}
                    className="w-10 h-11 rounded-lg bg-stone-950/90 border border-stone-600 flex items-center justify-center text-stone-200"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                )}
                {winchOwned && onActivateWinch && (
                  <button
                    onClick={onActivateWinch}
                    className="w-10 h-11 rounded-lg bg-cyan-950/90 border border-cyan-500 flex items-center justify-center text-cyan-300"
                  >
                    <Anchor className="w-4 h-4" />
                  </button>
                )}
                <button
                  onPointerDown={(e) => {
                    if (!engineOn) {
                      startedHoldRef.current = true;
                      try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
                      onIgnitionHold?.(true);
                    } else {
                      startedHoldRef.current = false;
                    }
                  }}
                  onPointerUp={(e) => {
                    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
                    onIgnitionHold?.(false);
                  }}
                  onPointerCancel={() => {
                    startedHoldRef.current = false;
                    onIgnitionHold?.(false);
                  }}
                  onClick={() => {
                    if (startedHoldRef.current) {
                      startedHoldRef.current = false;
                      return;
                    }
                    if (engineOn || !onIgnitionHold) onIgnition();
                  }}
                  title={engineOn ? 'Заглушити двигун' : 'Утримуйте щоб завести двигун'}
                  className={`px-2.5 h-11 rounded-lg border flex items-center justify-center gap-1 text-[11px] font-bold transition-colors select-none touch-none ${
                    engineOn
                      ? 'bg-lime-950/90 border-lime-500 text-lime-300'
                      : 'bg-amber-950/95 border-amber-500 text-amber-300'
                  }`}
                >
                  <KeyRound className="w-4 h-4" />
                  <span>{engineOn ? 'Стоп' : 'Пуск'}</span>
                </button>
                <button onClick={onHitch} className="w-11 h-11 rounded-lg bg-stone-950/90 border border-stone-600 flex items-center justify-center text-sky-400" title="Причепити">
                  <Link2 className="w-5 h-5" />
                </button>
                <button
                  onClick={onLowerImplement}
                  title={implementLowered ? 'Підняти' : 'Опустити'}
                  className={`w-11 h-11 rounded-lg border flex items-center justify-center ${
                    implementLowered ? 'bg-amber-900/90 border-amber-400 text-amber-300' : 'bg-stone-950/90 border-stone-600 text-stone-300'
                  }`}
                >
                  <ArrowDownToLine className="w-5 h-5" />
                </button>
                <button
                  onClick={onToggleImplementActive}
                  title={implementActive ? 'Вимкнути' : 'Увімкнути'}
                  className={`w-11 h-11 rounded-lg border flex items-center justify-center ${
                    implementActive ? 'bg-emerald-900/90 border-emerald-400 text-emerald-300' : 'bg-stone-950/90 border-stone-600 text-stone-300'
                  }`}
                >
                  <Power className="w-5 h-5" />
                </button>
                <button onClick={onToggleCamera} className="w-11 h-11 rounded-lg bg-stone-950/90 border border-stone-600 flex items-center justify-center text-stone-200" title="Камера">
                  <Camera className="w-5 h-5" />
                </button>
                <button onClick={onEnterExit} className="w-11 h-11 rounded-lg bg-red-900/85 border border-red-600 flex items-center justify-center text-white" title="Вийти">
                  <RotateCcw className="w-5 h-5" />
                </button>
              </div>
            )}
            <button
              onClick={stopSliderThrottle}
              className="px-3.5 h-11 rounded-xl bg-red-950/90 border border-red-600 active:bg-red-700 flex items-center gap-1.5 text-xs font-bold text-red-100 shadow-lg"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              СТОП (0%)
            </button>
          </div>

          {/* Vertical Throttle Slider */}
          <div className="flex flex-col items-center gap-1">
            <span className="px-2 py-0.5 rounded bg-stone-950/90 border border-stone-700 text-[10px] font-mono-tech font-bold text-amber-300">
              ТЯГА {displayThrottlePct > 0 ? `+${displayThrottlePct}%` : `${displayThrottlePct}%`}
            </span>
            <div
              onPointerDown={handleLeverDown}
              onPointerMove={handleLeverMove}
              onPointerUp={handleLeverUp}
              onPointerCancel={handleLeverUp}
              onLostPointerCapture={handleLeverUp}
              className="relative w-16 h-40 rounded-2xl bg-stone-950/90 border-2 border-stone-600 flex flex-col items-center justify-between py-2 shadow-2xl touch-none"
            >
              <span className="text-[10px] font-bold text-emerald-400">▲ ГАЗ</span>
              <div className="w-8 h-0.5 bg-stone-600" />
              <span className="text-[10px] font-bold text-red-400">▼ НАЗАД</span>
              <div
                style={{
                  transform: `translateY(${-(displayThrottlePct / 100) * 56}px)`,
                }}
                className={`absolute top-1/2 -mt-5 w-13 h-10 rounded-xl border-2 flex items-center justify-center shadow-lg pointer-events-none ${
                  displayThrottlePct > 0
                    ? 'bg-emerald-600 border-emerald-300 text-white'
                    : displayThrottlePct < 0
                    ? 'bg-red-700 border-red-300 text-white'
                    : 'bg-stone-800 border-amber-400 text-amber-300'
                }`}
              >
                <div className="w-6 h-1 rounded-full bg-white/80" />
              </div>
            </div>
          </div>
        </div>
      ) : touchEnabled ? (
        /* Classic Clutch / Brake / Gas Pedals + Simulator/Arcade Action Row */
        <div className="pointer-events-auto fixed right-4 bottom-40 sm:bottom-48 z-10 flex flex-col items-end gap-2">
          <div className="flex flex-wrap justify-end gap-1.5">
            {controlMode === 'simulator' ? (
              <>
                <button onClick={onGearDown} className="px-3 h-11 rounded-lg bg-stone-900/90 border border-stone-600 active:bg-stone-700 text-xs font-bold text-white">
                  КПП -
                </button>
                <button onClick={onGearUp} className="px-3 h-11 rounded-lg bg-stone-900/90 border border-stone-600 active:bg-amber-600 text-xs font-bold text-amber-400">
                  КПП +
                </button>
              </>
            ) : (
              <div className="flex items-center gap-1 rounded-lg bg-stone-950/90 border border-stone-700 p-1 shadow-lg">
                {(['R', 'N', 'D'] as AutoGearMode[]).map((m) => (
                  <button
                    key={m}
                    onClick={() => onSetAutoGear(m)}
                    className={`w-9 h-9 rounded font-mono-tech font-bold text-xs border transition-colors ${
                      autoGear === m
                        ? m === 'R'
                          ? 'bg-red-600 border-red-400 text-white'
                          : m === 'D'
                          ? 'bg-emerald-600 border-emerald-400 text-white'
                          : 'bg-amber-500 border-amber-300 text-stone-950'
                        : 'bg-stone-900 border-stone-700 text-stone-300'
                    }`}
                  >
                    {m}
                  </button>
                ))}
                {availableDriveModes.length > 1 && onCycleDriveMode && (
                  <button
                    onClick={onCycleDriveMode}
                    className={`px-2 h-9 rounded font-mono-tech font-bold text-[10px] border ${
                      driveMode === '4x4'
                        ? 'bg-sky-600 border-sky-400 text-white'
                        : 'bg-stone-900 border-stone-600 text-sky-300'
                    }`}
                  >
                    {driveMode === '4x4' ? '4×4' : driveMode}
                  </button>
                )}
                {hasDifflock && onToggleDifflock && (
                  <button
                    onClick={onToggleDifflock}
                    className={`px-2 h-9 rounded font-mono-tech font-bold text-[10px] border ${
                      difflock ? 'bg-amber-600 border-amber-300 text-stone-950' : 'bg-stone-900 border-stone-600 text-stone-300'
                    }`}
                  >
                    DIF
                  </button>
                )}
              </div>
            )}
            {onToggleLeftBlinker && (
              <button
                onClick={onToggleLeftBlinker}
                className={`w-10 h-11 rounded-lg border font-bold text-xs ${
                  leftBlinker ? 'bg-amber-500 text-stone-950 border-amber-300' : 'bg-stone-900/90 border-stone-600 text-stone-300'
                }`}
              >
                ◄
              </button>
            )}
            {onToggleHazard && (
              <button
                onClick={onToggleHazard}
                className={`w-10 h-11 rounded-lg border flex items-center justify-center ${
                  hazardLights ? 'bg-red-600 text-white border-red-400' : 'bg-stone-900/90 border-stone-600 text-stone-300'
                }`}
              >
                <AlertTriangle className="w-4 h-4" />
              </button>
            )}
            {onToggleRightBlinker && (
              <button
                onClick={onToggleRightBlinker}
                className={`w-10 h-11 rounded-lg border font-bold text-xs ${
                  rightBlinker ? 'bg-amber-500 text-stone-950 border-amber-300' : 'bg-stone-900/90 border-stone-600 text-stone-300'
                }`}
              >
                ►
              </button>
            )}
            {onHonkHorn && (
              <button
                onClick={onHonkHorn}
                className="w-10 h-11 rounded-lg bg-stone-900/90 border border-stone-600 flex items-center justify-center text-stone-200"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            )}
            {winchOwned && onActivateWinch && (
              <button
                onClick={onActivateWinch}
                className="w-10 h-11 rounded-lg bg-cyan-950/90 border border-cyan-500 flex items-center justify-center text-cyan-300"
              >
                <Anchor className="w-4 h-4" />
              </button>
            )}
            <button
              onPointerDown={(e) => {
                if (!engineOn) {
                  startedHoldRef.current = true;
                  try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
                  onIgnitionHold?.(true);
                } else {
                  startedHoldRef.current = false;
                }
              }}
              onPointerUp={(e) => {
                try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
                onIgnitionHold?.(false);
              }}
              onPointerCancel={() => {
                startedHoldRef.current = false;
                onIgnitionHold?.(false);
              }}
              onClick={() => {
                if (startedHoldRef.current) {
                  startedHoldRef.current = false;
                  return;
                }
                if (engineOn || !onIgnitionHold) onIgnition();
              }}
              title={engineOn ? 'Заглушити двигун' : 'Утримуйте щоб завести двигун'}
              className={`px-2.5 h-11 rounded-lg border flex items-center justify-center gap-1 text-[11px] font-bold transition-colors select-none touch-none ${
                engineOn
                  ? 'bg-lime-950/90 border-lime-500 text-lime-300'
                  : 'bg-amber-950/95 border-amber-500 text-amber-300'
              }`}
            >
              <KeyRound className="w-4 h-4" />
              <span>{engineOn ? 'Стоп' : 'Пуск'}</span>
            </button>
            <button onClick={onHitch} className="w-11 h-11 rounded-lg bg-stone-900/90 border border-stone-600 flex items-center justify-center text-sky-400">
              <Link2 className="w-5 h-5" />
            </button>
            <button
              onClick={onLowerImplement}
              title={implementLowered ? 'Підняти' : 'Опустити'}
              className={`w-11 h-11 rounded-lg border flex items-center justify-center ${
                implementLowered ? 'bg-amber-900/90 border-amber-400 text-amber-300' : 'bg-stone-900/90 border-stone-600 text-stone-300'
              }`}
            >
              <ArrowDownToLine className="w-5 h-5" />
            </button>
            <button
              onClick={onToggleImplementActive}
              title={implementActive ? 'Вимкнути' : 'Увімкнути'}
              className={`w-11 h-11 rounded-lg border flex items-center justify-center ${
                implementActive ? 'bg-emerald-900/90 border-emerald-400 text-emerald-300' : 'bg-stone-900/90 border-stone-600 text-stone-300'
              }`}
            >
              <Power className="w-5 h-5" />
            </button>
            <button onClick={onToggleCamera} className="w-11 h-11 rounded-lg bg-stone-900/90 border border-stone-600 flex items-center justify-center text-stone-200">
              <Camera className="w-5 h-5" />
            </button>
            <button onClick={onEnterExit} className="w-11 h-11 rounded-lg bg-red-900/85 border border-red-600 flex items-center justify-center text-white">
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>
          {/* Pedals Cluster (Ручник + Педаль зчеплення + Гальмо + Газ) */}
          <div className="flex items-end gap-2">
            <button
              {...holdBtn('handbrake')}
              className="w-13 h-14 rounded-xl bg-red-950/90 border border-red-700 active:bg-red-700 flex items-center justify-center text-[11px] font-bold text-red-200 touch-none"
            >
              Стоп
            </button>
            {controlMode === 'simulator' && (
              <button
                {...holdBtn('clutch')}
                title="Педаль зчеплення [Ctrl]"
                className={`w-15 h-20 rounded-xl border-2 flex flex-col items-center justify-between py-2 shadow-xl transition-transform touch-none ${
                  clutchActive
                    ? 'translate-y-1 bg-amber-600 border-amber-300 text-stone-950'
                    : 'bg-stone-900/95 border-stone-500 text-stone-100'
                }`}
              >
                <span className="text-[9px] font-bold uppercase">Зчепл</span>
                <div className="w-8 space-y-1">
                  <div className={`h-1 rounded-full ${clutchActive ? 'bg-stone-900/70' : 'bg-stone-600'}`} />
                  <div className={`h-1 rounded-full ${clutchActive ? 'bg-stone-900/70' : 'bg-stone-600'}`} />
                  <div className={`h-1 rounded-full ${clutchActive ? 'bg-stone-900/70' : 'bg-stone-600'}`} />
                </div>
                <span className="text-[9px] font-mono-tech font-bold">{clutchActive ? 'ВИТИСН' : 'C'}</span>
              </button>
            )}
            <button
              {...holdBtn('backward')}
              className="w-16 h-17 rounded-xl bg-stone-900/90 border-2 border-stone-600 active:bg-red-600 active:translate-y-1 flex flex-col items-center justify-center text-[11px] font-bold text-white transition-transform touch-none"
            >
              <ArrowDown className="w-5 h-5" />
              Гальмо
            </button>
            <button
              {...holdBtn('forward')}
              className="w-16 h-22 rounded-xl bg-emerald-800/90 border-2 border-emerald-500 active:bg-emerald-600 active:translate-y-1 flex flex-col items-center justify-center text-xs font-bold text-white shadow-lg transition-transform touch-none"
            >
              <ArrowUp className="w-6 h-6" />
              Газ
            </button>
          </div>
        </div>
      ) : controlMode === 'simulator' ? (
        /* Desktop Simulator Mode: On-screen Clutch Pedal + Gearbox buttons */
        <div className="pointer-events-auto fixed left-44 sm:left-48 bottom-16 z-10 flex items-end gap-2">
          <button
            {...holdBtn('clutch')}
            title="Педаль зчеплення [Ctrl]"
            className={`w-16 h-20 rounded-xl border-2 flex flex-col items-center justify-between py-2 shadow-xl transition-transform touch-none ${
              clutchActive
                ? 'translate-y-1 bg-amber-600 border-amber-300 text-stone-950'
                : 'bg-stone-900/92 border-stone-500 text-stone-100 hover:border-amber-400'
            }`}
          >
            <span className="text-[10px] font-bold uppercase">Зчеплення</span>
            <div className="w-9 space-y-1">
              <div className={`h-1 rounded-full ${clutchActive ? 'bg-stone-900/70' : 'bg-stone-600'}`} />
              <div className={`h-1 rounded-full ${clutchActive ? 'bg-stone-900/70' : 'bg-stone-600'}`} />
              <div className={`h-1 rounded-full ${clutchActive ? 'bg-stone-900/70' : 'bg-stone-600'}`} />
            </div>
            <span className="text-[9px] font-mono-tech font-bold">{clutchActive ? 'ВИТИСНУТО' : 'Ctrl'}</span>
          </button>
          <div className="flex flex-col gap-1.5">
            <button onClick={onGearUp} className="px-3 h-9 rounded-lg bg-stone-900/90 border border-stone-600 hover:border-amber-400 text-xs font-bold text-amber-400">
              КПП +
            </button>
            <button onClick={onGearDown} className="px-3 h-9 rounded-lg bg-stone-900/90 border border-stone-600 hover:border-stone-400 text-xs font-bold text-white">
              КПП -
            </button>
          </div>
        </div>
      ) : (
        /* Desktop Arcade Mode: D / N / R automatic selector (NO clutch) */
        <div className="pointer-events-auto fixed left-44 sm:left-48 bottom-16 z-10 flex items-center gap-1.5 rounded-xl bg-stone-950/90 border border-stone-700 p-1.5 shadow-xl">
          {(['R', 'N', 'D'] as AutoGearMode[]).map((m) => (
            <button
              key={m}
              onClick={() => onSetAutoGear(m)}
              className={`w-10 h-10 rounded-lg font-mono-tech font-bold text-sm border transition-colors ${
                autoGear === m
                  ? m === 'R'
                    ? 'bg-red-600 border-red-400 text-white'
                    : m === 'D'
                    ? 'bg-emerald-600 border-emerald-400 text-white'
                    : 'bg-amber-500 border-amber-300 text-stone-950'
                  : 'bg-stone-900 border-stone-700 text-stone-300 hover:border-stone-500'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
