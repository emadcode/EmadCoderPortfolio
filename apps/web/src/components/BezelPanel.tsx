import type { ComponentPropsWithoutRef, ElementType, ReactNode } from 'react';

type BezelPanelProps<T extends ElementType> = {
  as?: T;
  children: ReactNode;
  className?: string;
  coreClassName?: string;
} & Omit<ComponentPropsWithoutRef<T>, 'as' | 'children' | 'className'>;

/**
 * Architectural double-bezel frame:
 * Translucent hairline outer shell wrapping a deep core with a 1px top specular highlight.
 * Depth comes from precision hairlines rather than drop-shadow blur soup.
 */
export function BezelPanel<T extends ElementType = 'div'>({
  as,
  children,
  className = '',
  coreClassName = '',
  ...rest
}: BezelPanelProps<T>) {
  const Tag = (as ?? 'div') as ElementType;
  return (
    <Tag className={`bezel-shell ${className}`} {...rest}>
      <div className={`bezel-core h-full ${coreClassName}`}>{children}</div>
    </Tag>
  );
}
