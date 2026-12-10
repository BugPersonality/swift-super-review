# Lens: AI Checkbox Tests (`ai-checkbox-tests`)

Catch decorative, false-green LLM-generated tests that look complete on paper but fail to catch real regressions in the system under test (SUT).

## 1. False-Green Patterns

1. **Mock echo (testing the mock instead of the SUT):**
   - Stubbing `mockRepo.stubResult = [item]` and asserting only `mockRepo.fetchCalled == true` or `result == [item]` without exercising real transformation, filtering, mapping, ViewModel state transitions, or outgoing request arguments.
   - Mocking the SUT itself (e.g., mocking `Mapper`/`UseCase`) instead of its external collaborator.
2. **Tautological expected values:**
   - Recomputing `expected` in the test with the same production formula/helper (`let expected = price * (1 - discount)`) instead of explicit golden literals — a bug in the shared formula passes green in both places.
   - Tests that exercise only compiler-synthesized Swift memberwise `struct` initializers or `Equatable` while ignoring actual domain logic.
3. **Over-specified implementation mocks:**
   - Asserting exact private helper call counts/order or internal cache layout instead of observable state, returned values, or external requests — breaks on safe refactors while missing contract regressions.
4. **Hollow error & BDUI fallback tests:**
   - A test named `testDecodeUnknownWidgetFallback` that feeds only known valid JSON, or asserts only "did not throw" without verifying that surviving valid widgets/items still mapped and rendered while the malformed element was skipped.

## 2. Proof Requirement

Cite: (1) exact `@Test` / `func test...()` (`file:lines`), (2) corresponding SUT code (`file:lines`), (3) the concrete SUT bug/mutation that leaves the test **green**, and (4) the minimal stronger assertion.

## 3. Non-Defects (Skip)

- Short, focused unit tests verifying a real boundary invariant (empty array, zero divisor, missing root field) against explicit expected literals.
- Parameterized `@Test(arguments: ...)` tables over mappers/formatters with explicit input/output fixtures.
