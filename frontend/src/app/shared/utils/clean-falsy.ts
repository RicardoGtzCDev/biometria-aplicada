/**
 * Elimina las propiedades con valores "falsy" de un objeto.
 * Falsy values: false, 0, "", null, undefined, NaN.
 * @param obj El objeto a limpiar.
 * @returns Un nuevo objeto solo con las propiedades "truthy".
 */
export function cleanFalsy<T extends object>(obj: T): Partial<T> {
  return Object.entries(obj).reduce((acc, [key, value]) => {
    if (value) {
      acc[key as keyof T] = value;
    }
    return acc;
  }, {} as Partial<T>);
}
