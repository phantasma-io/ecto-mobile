export class Describer {
  private static FRegEx = new RegExp(/(?:this\.)(.+?(?= ))/g);
  static describe(val: Function, parent = false): string[] {
    var result:string[] = [];
    if (parent) {
      var proto = Object.getPrototypeOf(val.prototype);
      if (proto) {
        result = result.concat(this.describe(proto.constructor, parent));
      }
    }
    const vmt = val.toString().match(this.FRegEx)
    result = result.concat( vmt || []);
    /*.filter((x) => {
        x.replace("this.", "");
      })*/
    return result;
  }
}
