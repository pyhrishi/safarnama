/* npm test runs every part. npm test -- questions access runs only those. */
import{done}from'./lib.mjs';
const ALL=['smoke','questions','hostile','broken','access','many','photos','tools','details'],ask=process.argv.slice(2).filter(x=>ALL.includes(x));
for(const n of ask.length?ask:ALL)await(await import(`./${n}.mjs`)).default();
done();
