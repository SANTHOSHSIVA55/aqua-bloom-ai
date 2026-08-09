import { describe, it, expect } from 'vitest'
import { riskLevel, riskByProbability, paramHealth, LOW_THRESHOLD, MEDIUM_THRESHOLD, HIGH_THRESHOLD } from '../utils/risk'

describe('riskLevel', () => {
  it('classifies low below the low threshold', () => {
    expect(riskLevel(0)).toBe('low')
    expect(riskLevel(LOW_THRESHOLD - 1)).toBe('low')
  })

  it('classifies medium in [30, 55)', () => {
    expect(riskLevel(LOW_THRESHOLD)).toBe('medium')
    expect(riskLevel(40)).toBe('medium')
    expect(riskLevel(MEDIUM_THRESHOLD - 1)).toBe('medium')
  })

  it('classifies high in [55, 75)', () => {
    expect(riskLevel(MEDIUM_THRESHOLD)).toBe('high')
    expect(riskLevel(HIGH_THRESHOLD - 1)).toBe('high')
  })

  it('classifies critical at and above 75', () => {
    expect(riskLevel(HIGH_THRESHOLD)).toBe('critical')
    expect(riskLevel(99)).toBe('critical')
    expect(riskLevel(100)).toBe('critical')
  })
})

describe('riskByProbability', () => {
  it('returns matching visual styles for each level', () => {
    expect(riskByProbability(20).label).toBe('Safe Zone')
    expect(riskByProbability(45).label).toBe('Elevated Risk')
    expect(riskByProbability(60).label).toBe('Critical Threat')
    expect(riskByProbability(90).label).toBe('Critical Threat')
  })
})

describe('paramHealth', () => {
  it('scores ideal readings near 100', () => {
    expect(paramHealth({ key: 'temperature', value: 26 })).toBeGreaterThan(90)
    expect(paramHealth({ key: 'ph', value: 7.4 })).toBeGreaterThan(90)
    expect(paramHealth({ key: 'do', value: 7 })).toBeGreaterThan(90)
  })

  it('scores extreme readings low', () => {
    expect(paramHealth({ key: 'temperature', value: 36 })).toBeLessThan(50)
    expect(paramHealth({ key: 'ph', value: 9 })).toBeLessThan(50)
  })

  it('clamps within [5, 100] and returns 50 for unknown keys', () => {
    expect(paramHealth({ key: 'temperature', value: 1000 })).toBeGreaterThanOrEqual(5)
    expect(paramHealth({ key: 'nope', value: 123 })).toBe(50)
  })
})
