import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { Mail, Phone, Shield } from 'lucide-react'
import { motion } from 'framer-motion'

export default function AuthPage() {
  const { signInWithGoogle, signInWithPhoneOtp, verifyPhoneOtp } = useAuth()
  const [phone, setPhone] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)

  const handleGoogle = async () => {
    setLoading(true)
    try {
      await signInWithGoogle()
    } finally {
      setLoading(false)
    }
  }

  const handleSendOtp = async () => {
    setLoading(true)
    try {
      await signInWithPhoneOtp(phone)
      setOtpSent(true)
    } finally {
      setLoading(false)
    }
  }

  const handleVerify = async () => {
    setLoading(true)
    try {
      await verifyPhoneOtp(phone, otp)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-strong max-w-md w-full rounded-2xl p-8"
      >
        <div className="flex items-center gap-3 mb-6">
          <Shield className="text-neon-blue" />
          <h1 className="text-2xl font-semibold">E-MESG</h1>
        </div>

        <button onClick={handleGoogle} className="btn-primary w-full mb-4" disabled={loading}>
          <Mail className="mr-2 h-4 w-4" /> Continue with Google
        </button>

        <div className="relative my-6 text-center">
          <span className="text-white/50 text-sm">or</span>
        </div>

        <div className="space-y-3">
          <div className="flex gap-3">
            <div className="flex-1">
              <input
                className="input"
                placeholder="Phone number (+1...)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            {!otpSent ? (
              <button onClick={handleSendOtp} className="btn-primary" disabled={loading}>
                <Phone className="mr-2 h-4 w-4" /> Send OTP
              </button>
            ) : (
              <button onClick={handleVerify} className="btn-primary" disabled={loading}>
                Verify
              </button>
            )}
          </div>

          {otpSent && (
            <input
              className="input"
              placeholder="Enter OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
            />
          )}
        </div>
      </motion.div>
    </div>
  )
}
