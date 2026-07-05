'use client'

import { useState } from 'react'

import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  TextField,
  Typography
} from '@mui/material'

const COUNTY_OPTIONS = [
  'Broward',
  'Palm Beach',
  'Miami-Dade',
  'Treasure Coast',
  'Not sure yet'
]

const LIFESTYLE_OPTIONS = [
  'Golf',
  'Tennis / Pickleball',
  'Social & Dining',
  'Fitness & Spa',
  'Family Activities'
]

const BUDGET_OPTIONS = [
  'Under $500K',
  '$500K – $1M',
  '$1M – $2M',
  '$2M – $5M',
  '$5M+'
]

const MEMBERSHIP_OPTIONS = [
  'Equity (ownership stake)',
  'Non-equity (lower entry)',
  'Not sure — explain the difference'
]

const chipSx = (selected: boolean) => ({
  bgcolor: selected ? '#C4A96E' : 'transparent',
  color: selected ? '#0F1621' : '#fff',
  border: '1px solid',
  borderColor: selected ? '#C4A96E' : 'rgba(255,255,255,0.4)',
  fontWeight: selected ? 700 : 400,
  fontSize: '14px',
  px: 0.5,
  py: 2.25,
  '&:hover': { bgcolor: selected ? '#C4A96E' : 'rgba(255,255,255,0.1)' }
})

const textFieldSx = {
  '& .MuiOutlinedInput-root': {
    bgcolor: '#fff',
    borderRadius: 1,
    '& fieldset': { borderColor: 'transparent' }
  }
}

// 3 quiz steps + contact step. Answers ride along in the lead message so
// they land in the CRM as a qualified, pre-segmented buyer lead.
const STEPS = ['Area', 'Lifestyle', 'Budget', 'Contact'] as const

const ClubMatchQuiz = () => {
  const [step, setStep] = useState(0)
  const [county, setCounty] = useState('')
  const [lifestyles, setLifestyles] = useState<string[]>([])
  const [budget, setBudget] = useState('')
  const [membership, setMembership] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  const toggleLifestyle = (value: string) => {
    setLifestyles((prev) =>
      prev.includes(value)
        ? prev.filter((v) => v !== value)
        : [...prev, value]
    )
  }

  const canAdvance = () => {
    if (step === 0) return !!county
    if (step === 1) return lifestyles.length > 0
    if (step === 2) return !!budget && !!membership
    return name.trim().length > 1 && /\S+@\S+\.\S+/.test(email)
  }

  const handleSubmit = async () => {
    setSubmitting(true)
    setError('')
    try {
      const message = [
        `Club match quiz results:`,
        `Preferred area: ${county}`,
        `Lifestyle priorities: ${lifestyles.join(', ')}`,
        `Budget: ${budget}`,
        `Membership preference: ${membership}`
      ].join('\n')

      const res = await fetch('/api/suresend/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          message,
          formType: 'club-match-quiz',
          source: 'homepage-quiz'
        })
      })
      if (!res.ok) throw new Error(`Lead submit failed (${res.status})`)
      setSubmitted(true)
    } catch (err) {
      console.error('ClubMatchQuiz::submit error', err)
      setError('Something went wrong — please try again or call us.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Box
      sx={{
        py: { xs: 6, md: 10 },
        background: 'linear-gradient(135deg, #1a3a4a 0%, #0F1621 100%)'
      }}
    >
      <Container maxWidth="md">
        <Typography
          variant="h2"
          sx={{
            textAlign: 'center',
            fontSize: { xs: '24px', sm: '32px', md: '42px' },
            fontWeight: 200,
            letterSpacing: { xs: '3px', md: '6px' },
            textTransform: 'uppercase',
            color: '#fff',
            mb: 1.5
          }}
        >
          Which Club Fits You?
        </Typography>
        <Typography
          sx={{
            textAlign: 'center',
            color: 'rgba(255,255,255,0.7)',
            mb: 5,
            maxWidth: 560,
            mx: 'auto'
          }}
        >
          Answer four quick questions and we&apos;ll send you a shortlist of
          clubs matched to your lifestyle and budget.
        </Typography>

        {submitted ? (
          <Box sx={{ textAlign: 'center' }}>
            <Typography
              sx={{ color: '#C4A96E', fontSize: '22px', fontWeight: 700, mb: 1 }}
            >
              Thanks, {name.split(' ')[0]}!
            </Typography>
            <Typography sx={{ color: 'rgba(255,255,255,0.8)' }}>
              Your club shortlist is on its way. We&apos;ll follow up
              personally within one business day.
            </Typography>
          </Box>
        ) : (
          <Box sx={{ maxWidth: 640, mx: 'auto' }}>
            {/* Step indicator */}
            <Box sx={{ display: 'flex', gap: 1, mb: 4, justifyContent: 'center' }}>
              {STEPS.map((label, i) => (
                <Typography
                  key={label}
                  sx={{
                    fontSize: '12px',
                    letterSpacing: '1px',
                    textTransform: 'uppercase',
                    color: i === step ? '#C4A96E' : 'rgba(255,255,255,0.4)',
                    fontWeight: i === step ? 700 : 400
                  }}
                >
                  {i + 1}. {label}
                  {i < STEPS.length - 1 ? '  — ' : ''}
                </Typography>
              ))}
            </Box>

            {step === 0 && (
              <>
                <Typography sx={{ color: '#fff', mb: 2, textAlign: 'center' }}>
                  Where do you want to be?
                </Typography>
                <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', justifyContent: 'center' }}>
                  {COUNTY_OPTIONS.map((opt) => (
                    <Chip
                      key={opt}
                      label={opt}
                      onClick={() => setCounty(opt)}
                      sx={chipSx(county === opt)}
                    />
                  ))}
                </Box>
              </>
            )}

            {step === 1 && (
              <>
                <Typography sx={{ color: '#fff', mb: 2, textAlign: 'center' }}>
                  What matters most? (pick any)
                </Typography>
                <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', justifyContent: 'center' }}>
                  {LIFESTYLE_OPTIONS.map((opt) => (
                    <Chip
                      key={opt}
                      label={opt}
                      onClick={() => toggleLifestyle(opt)}
                      sx={chipSx(lifestyles.includes(opt))}
                    />
                  ))}
                </Box>
              </>
            )}

            {step === 2 && (
              <>
                <Typography sx={{ color: '#fff', mb: 2, textAlign: 'center' }}>
                  Home budget
                </Typography>
                <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', justifyContent: 'center', mb: 4 }}>
                  {BUDGET_OPTIONS.map((opt) => (
                    <Chip
                      key={opt}
                      label={opt}
                      onClick={() => setBudget(opt)}
                      sx={chipSx(budget === opt)}
                    />
                  ))}
                </Box>
                <Typography sx={{ color: '#fff', mb: 2, textAlign: 'center' }}>
                  Membership structure preference
                </Typography>
                <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', justifyContent: 'center' }}>
                  {MEMBERSHIP_OPTIONS.map((opt) => (
                    <Chip
                      key={opt}
                      label={opt}
                      onClick={() => setMembership(opt)}
                      sx={chipSx(membership === opt)}
                    />
                  ))}
                </Box>
              </>
            )}

            {step === 3 && (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <TextField
                  placeholder="Full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  fullWidth
                  sx={textFieldSx}
                />
                <TextField
                  placeholder="Email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  fullWidth
                  sx={textFieldSx}
                />
                <TextField
                  placeholder="Phone (optional)"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  fullWidth
                  sx={textFieldSx}
                />
                {error && (
                  <Typography sx={{ color: '#ff8a80', fontSize: '14px' }}>
                    {error}
                  </Typography>
                )}
              </Box>
            )}

            <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, mt: 5 }}>
              {step > 0 && (
                <Button
                  onClick={() => setStep((s) => s - 1)}
                  sx={{
                    color: 'rgba(255,255,255,0.7)',
                    textTransform: 'uppercase',
                    letterSpacing: '1px',
                    fontSize: '13px'
                  }}
                >
                  Back
                </Button>
              )}
              <Button
                variant="contained"
                disabled={!canAdvance() || submitting}
                onClick={
                  step < STEPS.length - 1
                    ? () => setStep((s) => s + 1)
                    : handleSubmit
                }
                sx={{
                  bgcolor: '#C4A96E',
                  color: '#0F1621',
                  fontWeight: 700,
                  letterSpacing: '1px',
                  textTransform: 'uppercase',
                  px: 5,
                  py: 1.25,
                  '&:hover': { bgcolor: '#b89a5e' },
                  '&.Mui-disabled': {
                    bgcolor: 'rgba(196,169,110,0.3)',
                    color: 'rgba(15,22,33,0.5)'
                  }
                }}
              >
                {submitting ? (
                  <CircularProgress size={22} sx={{ color: '#0F1621' }} />
                ) : step < STEPS.length - 1 ? (
                  'Next'
                ) : (
                  'Get My Club Matches'
                )}
              </Button>
            </Box>
          </Box>
        )}
      </Container>
    </Box>
  )
}

export default ClubMatchQuiz
