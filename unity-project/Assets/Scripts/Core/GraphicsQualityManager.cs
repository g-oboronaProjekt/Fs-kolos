using System;
using UnityEngine;
using UnityEngine.Rendering.Universal;

namespace Stav3D.Core
{
    public enum QualityPreset
    {
        Low,
        Medium,
        High,
        Ultra
    }

    [Serializable]
    public class GraphicsConfigData
    {
        public QualityPreset preset = QualityPreset.Medium;
        public float renderScale = 1.0f;
        public int msaaSamples = 2;
        public int shadowResolution = 2048;
        public float drawDistance = 1200f;
        public float grassDensity = 0.7f;
        public int fpsLimit = 60;
        public bool vsync = true;
        public bool dynamicResolution = true;
        public bool postProcessing = true;
        public bool rayTracingSupported;
    }

    /// <summary>
    /// Керує 4 профілями графіки (LOW / MEDIUM / HIGH / ULTRA), налаштуваннями URP та захистом від просідань FPS.
    /// </summary>
    public class GraphicsQualityManager : MonoBehaviour
    {
        public GraphicsConfigData config = new GraphicsConfigData();
        public Camera mainCamera;

        private float _fpsSampleTimer;
        private int _frameCount;

        private void Start()
        {
            ApplySettings();
        }

        private void Update()
        {
            if (!config.dynamicResolution) return;
            _frameCount++;
            _fpsSampleTimer += Time.unscaledDeltaTime;
            if (_fpsSampleTimer >= 4f)
            {
                float avgFps = _frameCount / _fpsSampleTimer;
                if (avgFps < 26f && config.renderScale > 0.65f)
                {
                    config.renderScale = Mathf.Max(0.65f, config.renderScale - 0.1f);
                    ApplySettings();
                }
                _frameCount = 0;
                _fpsSampleTimer = 0f;
            }
        }

        public void ApplyPreset(QualityPreset preset)
        {
            config.preset = preset;
            switch (preset)
            {
                case QualityPreset.Low:
                    config.renderScale = 0.75f;
                    config.msaaSamples = 1;
                    config.shadowResolution = 512;
                    config.drawDistance = 600f;
                    config.grassDensity = 0.3f;
                    QualitySettings.SetQualityLevel(0, true);
                    break;
                case QualityPreset.Medium:
                    config.renderScale = 0.9f;
                    config.msaaSamples = 2;
                    config.shadowResolution = 1024;
                    config.drawDistance = 1000f;
                    config.grassDensity = 0.6f;
                    QualitySettings.SetQualityLevel(1, true);
                    break;
                case QualityPreset.High:
                    config.renderScale = 1.0f;
                    config.msaaSamples = 4;
                    config.shadowResolution = 2048;
                    config.drawDistance = 1600f;
                    config.grassDensity = 0.85f;
                    QualitySettings.SetQualityLevel(2, true);
                    break;
                case QualityPreset.Ultra:
                    config.renderScale = 1.15f;
                    config.msaaSamples = 4;
                    config.shadowResolution = 4096;
                    config.drawDistance = 2200f;
                    config.grassDensity = 1.0f;
                    QualitySettings.SetQualityLevel(3, true);
                    break;
            }
            ApplySettings();
        }

        public void ApplySettings()
        {
            UniversalRenderPipelineAsset urp = QualitySettings.renderPipeline as UniversalRenderPipelineAsset;
            if (urp != null)
            {
                urp.renderScale = config.renderScale;
                urp.msaaSampleCount = config.msaaSamples;
                urp.shadowDistance = Mathf.Min(180f, config.drawDistance * 0.18f);
            }

            if (mainCamera != null)
            {
                mainCamera.farClipPlane = config.drawDistance;
            }

            QualitySettings.vSyncCount = config.vsync ? 1 : 0;
            Application.targetFrameRate = config.fpsLimit > 0 ? config.fpsLimit : -1;
            config.rayTracingSupported = SystemInfo.supportsRayTracing;
        }
    }
}
