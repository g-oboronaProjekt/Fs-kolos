using UnityEngine;

namespace Stav3D.Environment
{
    public enum SeasonType
    {
        Spring,
        Summer,
        Autumn,
        Winter
    }

    public enum WeatherCondition
    {
        Clear,
        Cloudy,
        Rain,
        Fog,
        Snow,
        Windy
    }

    /// <summary>
    /// Динамічний цикл доби, 4 пори року та погодні ефекти (дощ, сніг, туман, вітер).
    /// </summary>
    public class WeatherSeasonsManager : MonoBehaviour
    {
        [Header("Час доби та сезон")]
        [Range(0f, 24f)] public float timeOfDayHours = 9.5f;
        public float dayLengthSeconds = 900f;
        public int currentDay = 1;
        public SeasonType season = SeasonType.Summer;
        public WeatherCondition weather = WeatherCondition.Clear;

        [Header("Сцена та частинки")]
        public Light sunLight;
        public ParticleSystem rainParticles;
        public ParticleSystem snowParticles;
        public WindZone worldWindZone;

        private void Update()
        {
            float hoursPerSec = 24f / Mathf.Max(60f, dayLengthSeconds);
            timeOfDayHours += Time.deltaTime * hoursPerSec;
            if (timeOfDayHours >= 24f)
            {
                timeOfDayHours -= 24f;
                currentDay++;
            }

            UpdateLighting();
            UpdateWeatherEffects();
        }

        public void SetSeasonAndWeather(SeasonType newSeason, WeatherCondition newWeather)
        {
            season = newSeason;
            weather = newWeather;
            UpdateWeatherEffects();
        }

        private void UpdateLighting()
        {
            if (sunLight == null) return;
            float sunAngle = ((timeOfDayHours - 6f) / 24f) * 360f;
            sunLight.transform.rotation = Quaternion.Euler(sunAngle, -28f, 0f);

            float daylight = Mathf.Clamp01(Mathf.Sin(((timeOfDayHours - 6f) / 12f) * Mathf.PI));
            sunLight.intensity = weather == WeatherCondition.Cloudy || weather == WeatherCondition.Rain
                ? Mathf.Lerp(0.08f, 0.75f, daylight)
                : Mathf.Lerp(0.08f, 1.45f, daylight);
        }

        private void UpdateWeatherEffects()
        {
            if (rainParticles != null)
            {
                if (weather == WeatherCondition.Rain && !rainParticles.isPlaying) rainParticles.Play();
                else if (weather != WeatherCondition.Rain && rainParticles.isPlaying) rainParticles.Stop();
            }

            if (snowParticles != null)
            {
                bool shouldSnow = weather == WeatherCondition.Snow || season == SeasonType.Winter && weather == WeatherCondition.Cloudy;
                if (shouldSnow && !snowParticles.isPlaying) snowParticles.Play();
                else if (!shouldSnow && snowParticles.isPlaying) snowParticles.Stop();
            }

            RenderSettings.fog = true;
            RenderSettings.fogDensity = weather == WeatherCondition.Fog ? 0.018f : (weather == WeatherCondition.Rain ? 0.005f : 0.0016f);

            if (worldWindZone != null)
            {
                worldWindZone.windMain = weather == WeatherCondition.Windy ? 1.8f : 0.45f;
            }
        }
    }
}
