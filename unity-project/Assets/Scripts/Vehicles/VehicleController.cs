using UnityEngine;

namespace Stav3D.Vehicles
{
    public enum ControlProfile
    {
        Simulator,
        Arcade
    }

    public enum ThrottleInputStyle
    {
        Pedals,
        Slider
    }

    public enum SteerInputStyle
    {
        Wheel,
        Buttons,
        Slider
    }

    public enum VehicleType
    {
        Motoblock,
        Tractor,
        Combine,
        Car,
        Truck
    }

    /// <summary>
    /// Реалістична фізика техніки (починаючи з першого мотоблока «Зубр» HT-105 до МТЗ-80, Т-150 та комбайнів).
    /// Підтримує вибір керування «Симулятор» (КПП R/N/1-5, зчеплення, запалювання, глухне двигун) та «Аркада».
    /// </summary>
    [RequireComponent(typeof(Rigidbody))]
    public class VehicleController : MonoBehaviour
    {
        [Header("Профіль техніки")]
        public string vehicleId = "v_motoblock_home";
        public string displayNameUk = "Мотоблок «Зубр» HT-105";
        public VehicleType vehicleType = VehicleType.Motoblock;
        public ControlProfile controlProfile = ControlProfile.Simulator;
        public ThrottleInputStyle throttleInputStyle = ThrottleInputStyle.Pedals;
        public SteerInputStyle steerInputStyle = SteerInputStyle.Wheel;

        [Header("Колеса (WheelColliders)")]
        public WheelCollider frontLeft;
        public WheelCollider frontRight;
        public WheelCollider rearLeft;
        public WheelCollider rearRight;
        public float maxMotorTorque = 950f;
        public float maxSteerAngle = 32f;
        public float maxBrakeTorque = 2400f;

        [Header("Двигун та КПП")]
        public bool engineRunning;
        public int gearIndex = 0; // -1 = R, 0 = N, 1..5
        public float rpm = 780f;
        public float fuelLiters = 8f;
        public float fuelCapacity = 8f;
        public float speedKmh;

        [Header("Фари та звук")]
        public Light[] headlights;
        public bool lightsOn;
        public AudioSource engineAudio;

        private Rigidbody _rb;
        private bool _clutchPressed;
        private float _throttle;
        private float _brake;
        private float _steer;
        private float _throttleSlider; // -1..1 тяга повзунком

        private static readonly float[] GearRatios = { -2.8f, 0f, 3.8f, 2.5f, 1.75f, 1.25f, 0.92f };

        private void Awake()
        {
            _rb = GetComponent<Rigidbody>();
            _rb.centerOfMass = new Vector3(0f, -0.35f, 0f);
            if (vehicleType == VehicleType.Motoblock)
            {
                engineRunning = false;
                maxMotorTorque = 420f;
            }
        }

        private void Update()
        {
            ReadInputs();

            if (Input.GetKeyDown(KeyCode.L))
            {
                ToggleLights();
            }
            if (Input.GetKeyDown(KeyCode.I))
            {
                ToggleIgnition();
            }
            if (controlProfile == ControlProfile.Simulator)
            {
                if (Input.GetKeyDown(KeyCode.E)) ShiftGear(1);
                if (Input.GetKeyDown(KeyCode.Q)) ShiftGear(-1);
            }

            UpdateEngineAudio();
        }

        private void FixedUpdate()
        {
            speedKmh = _rb.linearVelocity.magnitude * 3.6f;

            if (fuelLiters <= 0.01f)
            {
                engineRunning = false;
            }

            float torque = 0f;
            if (engineRunning)
            {
                if (throttleInputStyle == ThrottleInputStyle.Slider && Mathf.Abs(_throttleSlider) > 0.02f)
                {
                    if (controlProfile == ControlProfile.Arcade)
                    {
                        float targetKmh = _throttleSlider * 42f;
                        float diff = targetKmh - speedKmh * Mathf.Sign(Vector3.Dot(_rb.linearVelocity, transform.forward));
                        torque = Mathf.Clamp(diff * 0.25f, -1f, 1f) * maxMotorTorque * 1.15f;
                        gearIndex = _throttleSlider < -0.05f ? -1 : (_throttleSlider > 0.05f ? 1 : 0);
                    }
                    else if (!_clutchPressed && gearIndex != 0)
                    {
                        float ratio = GearRatios[Mathf.Clamp(gearIndex + 1, 0, GearRatios.Length - 1)];
                        torque = Mathf.Clamp01(_throttleSlider) * maxMotorTorque * (ratio / 2.2f);
                    }
                }
                else if (controlProfile == ControlProfile.Arcade)
                {
                    float dir = Input.GetAxis("Vertical");
                    torque = dir * maxMotorTorque;
                    gearIndex = dir < -0.05f ? -1 : (dir > 0.05f ? 1 : 0);
                }
                else
                {
                    if (!_clutchPressed && gearIndex != 0)
                    {
                        float ratio = GearRatios[Mathf.Clamp(gearIndex + 1, 0, GearRatios.Length - 1)];
                        torque = _throttle * maxMotorTorque * (ratio / 2.2f);

                        // Заглухання без газу на вищій передачі
                        if (gearIndex >= 2 && speedKmh < 3.5f && _throttle < 0.1f)
                        {
                            engineRunning = false;
                        }
                    }
                }

                float burnRate = (0.002f + Mathf.Abs(_throttle) * 0.012f) * Time.fixedDeltaTime;
                fuelLiters = Mathf.Max(0f, fuelLiters - burnRate);
            }

            ApplyWheels(torque, _steer * maxSteerAngle, _brake * maxBrakeTorque);
            rpm = engineRunning ? Mathf.Lerp(rpm, 820f + Mathf.Abs(speedKmh) * 58f + Mathf.Max(_throttle, Mathf.Abs(_throttleSlider)) * 1400f, Time.fixedDeltaTime * 6f) : 0f;
        }

        public void SetSliderThrottle(float lever)
        {
            _throttleSlider = Mathf.Clamp(lever, -1f, 1f);
        }

        public void StopSliderThrottle()
        {
            _throttleSlider = 0f;
        }

        public void SetTouchInputs(float throttle, float brake, float steer, bool clutch)
        {
            _throttle = Mathf.Clamp01(throttle);
            _brake = Mathf.Clamp01(brake);
            _steer = Mathf.Clamp(steer, -1f, 1f);
            _clutchPressed = clutch;
        }

        public void ToggleIgnition()
        {
            if (fuelLiters <= 0f) return;
            engineRunning = !engineRunning;
        }

        public void ToggleLights()
        {
            lightsOn = !lightsOn;
            if (headlights == null) return;
            for (int i = 0; i < headlights.Length; i++)
            {
                if (headlights[i] != null) headlights[i].enabled = lightsOn;
            }
        }

        public void ShiftGear(int delta)
        {
            if (controlProfile == ControlProfile.Simulator && !_clutchPressed && gearIndex != 0)
            {
                return;
            }
            gearIndex = Mathf.Clamp(gearIndex + delta, -1, 5);
        }

        private void ReadInputs()
        {
            _throttle = Mathf.Max(_throttle, Input.GetKey(KeyCode.W) ? 1f : 0f);
            _brake = Mathf.Max(_brake, Input.GetKey(KeyCode.S) || Input.GetKey(KeyCode.Space) ? 1f : 0f);
            float keySteer = Input.GetAxis("Horizontal");
            if (Mathf.Abs(keySteer) > 0.02f) _steer = keySteer;
            if (Input.GetKey(KeyCode.C)) _clutchPressed = true;
            else if (!Input.GetKey(KeyCode.C)) _clutchPressed = false;
        }

        private void ApplyWheels(float motorTorque, float steerAngle, float brakeTorque)
        {
            if (frontLeft != null) frontLeft.steerAngle = steerAngle;
            if (frontRight != null) frontRight.steerAngle = steerAngle;

            WheelCollider[] all = { frontLeft, frontRight, rearLeft, rearRight };
            for (int i = 0; i < all.Length; i++)
            {
                if (all[i] == null) continue;
                if (i >= 2 || vehicleType == VehicleType.Motoblock)
                {
                    all[i].motorTorque = motorTorque;
                }
                all[i].brakeTorque = brakeTorque;
            }
        }

        private void UpdateEngineAudio()
        {
            if (engineAudio == null) return;
            if (engineRunning && !engineAudio.isPlaying) engineAudio.Play();
            if (!engineRunning && engineAudio.isPlaying) engineAudio.Stop();
            float basePitch = vehicleType switch
            {
                VehicleType.Motoblock => 0.62f,
                VehicleType.Tractor => 0.72f,
                VehicleType.Combine => 0.68f,
                VehicleType.Truck => 0.70f,
                _ => 0.92f
            };
            engineAudio.pitch = Mathf.Clamp(basePitch + (rpm / 2900f), 0.60f, 2.15f);
        }
    }
}
