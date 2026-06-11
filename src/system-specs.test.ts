import { estimateModelMemoryGB } from './system-specs';

describe('estimateModelMemoryGB', () => {
  it('returns default 7B * 0.6 + 1 for unrecognized model IDs', () => {
    // 7 * 0.6 + 1 = 5.2
    expect(estimateModelMemoryGB('some-unknown-model')).toBeCloseTo(5.2);
  });

  it('extracts parameter count from model ID (e.g. "llama3:8b")', () => {
    // 8 * 0.6 + 1 = 5.8
    expect(estimateModelMemoryGB('llama3:8b')).toBeCloseTo(5.8);
  });

  it('handles decimal parameter counts (e.g. "qwen2.5:1.5b")', () => {
    // 1.5 * 0.6 + 1 = 1.9
    expect(estimateModelMemoryGB('qwen2.5:1.5b')).toBeCloseTo(1.9);
  });

  it('handles large models (e.g. "llama2:70b")', () => {
    // 70 * 0.6 + 1 = 43
    expect(estimateModelMemoryGB('llama2:70b')).toBeCloseTo(43);
  });

  it('uses q8 quantization factor for q8 models', () => {
    // 7 * 1.0 + 1 = 8
    expect(estimateModelMemoryGB('mistral:7b-q8')).toBeCloseTo(8);
  });

  it('uses q5 quantization factor', () => {
    // 13 * 0.7 + 1 = 10.1
    expect(estimateModelMemoryGB('llama2:13b-q5')).toBeCloseTo(10.1);
  });

  it('uses q6 quantization factor', () => {
    // 7 * 0.8 + 1 = 6.6
    expect(estimateModelMemoryGB('mistral:7b-q6')).toBeCloseTo(6.6);
  });

  it('uses fp16 quantization factor', () => {
    // 7 * 2.0 + 1 = 15
    expect(estimateModelMemoryGB('mistral:7b-fp16')).toBeCloseTo(15);
  });

  it('handles 8bit variant', () => {
    // 3 * 1.0 + 1 = 4
    expect(estimateModelMemoryGB('phi3:3b-8bit')).toBeCloseTo(4);
  });

  it('handles bf16 variant', () => {
    // 1 * 2.0 + 1 = 3
    expect(estimateModelMemoryGB('tinyllama:1b-bf16')).toBeCloseTo(3);
  });

  it('handles f16 variant', () => {
    // 7 * 2.0 + 1 = 15
    expect(estimateModelMemoryGB('codellama:7b-f16')).toBeCloseTo(15);
  });

  it('is case-insensitive for model IDs', () => {
    expect(estimateModelMemoryGB('LLAMA3:8B')).toBeCloseTo(5.8);
    expect(estimateModelMemoryGB('Mistral:7B-FP16')).toBeCloseTo(15);
  });

  it('handles model IDs with "fp8"', () => {
    // fp8 matches q8|8bit|fp8 → bytesPerParam = 1.0
    // 7 * 1.0 + 1 = 8
    expect(estimateModelMemoryGB('llama:7b-fp8')).toBeCloseTo(8);
  });
});
