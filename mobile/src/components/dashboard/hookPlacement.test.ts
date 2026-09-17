import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

// Structural regression guard using the existing TypeScript parser. This does
// not replace a device loading-to-loaded smoke test or general hooks linting.
describe('dashboard hook placement', () => {
  it('keeps memo hooks in unconditional top-level declarations', () => {
    const source = ts.createSourceFile(
      'index.tsx',
      readFileSync('app/(tabs)/index.tsx', 'utf8'),
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    const dashboard = source.statements.find(
      (node): node is ts.FunctionDeclaration =>
        ts.isFunctionDeclaration(node) && node.name?.text === 'DashboardScreen',
    );
    expect(dashboard?.body).toBeDefined();
    const invalidCalls: string[] = [];
    let memoCount = 0;
    function visit(node: ts.Node) {
      if (ts.isCallExpression(node) && node.expression.getText(source) === 'React.useMemo') {
        memoCount++;
        const declaration = node.parent;
        const list = declaration.parent;
        const statement = list.parent;
        if (!ts.isVariableDeclaration(declaration)
          || !ts.isVariableDeclarationList(list)
          || !ts.isVariableStatement(statement)
          || statement.parent !== dashboard?.body) {
          invalidCalls.push(node.getText(source));
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(dashboard!);
    expect(memoCount).toBeGreaterThan(0);
    expect(invalidCalls).toEqual([]);
  });
});
