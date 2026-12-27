"""Run offline production safety tests with python -m unittest discover -s tools."""
import datetime as dt
import unittest
from reserve import audit, reserve, level, signatures, render, banks, scramble_order
from puzzle_factory import validate, generate

class ProductionTests(unittest.TestCase):
    def test_audit(self):
        _,schedule,records,sigs,errors=audit()
        dates=[x[0] for x in schedule]
        self.assertEqual(dates,sorted(set(dates)))
        for d,n,label,theme in schedule:
            self.assertEqual(label,level(dt.date.fromisoformat(d)))
            self.assertTrue(theme.strip())
            name=f'daily-{d}.html'
            if name in records:
                import re
                self.assertNotIn(records[name][2],re.sub(r'[^A-Z]','',theme.upper()))
        valid,gaps=reserve(dt.date(2026,12,12),schedule,sigs,errors)
        self.assertEqual(len(valid)+len(gaps),30)
        # Check that historical anomalies are not treated as future replacement requests.
        self.assertTrue(all(date>'2026-12-12' for date,_ in gaps))
    def test_reordered_answers(self):
        e=[dict(w='CAT',cl='Pet',r=0,c=0,d='A'),dict(w='ART',cl='Creative work',r=0,c=1,d='D')]
        self.assertEqual(signatures(e,'CAR'),signatures(list(reversed(e)),'CAR'))
        validate(e,['0,0','0,1','1,1'],'CAR')
        with self.assertRaises(ValueError): validate(e,['0,0','0,1','0,1'],'CAR')
        with self.assertRaises(ValueError): validate(e+[dict(w='DOG',cl='Pet',r=9,c=9,d='A')])
        with self.assertRaises(ValueError): validate([e[0],dict(e[1],w='DOG')])
    def test_scramble_quality(self):
        import random
        from collections import Counter
        for b in banks():
            target=b['target']
            n=len(target)
            forbidden={word[i:]+word[:i] for word in (target,target[::-1]) for i in range(n)}
            for seed in range(30):
                random.seed(seed)
                letters=list(target); random.shuffle(letters)
                order=scramble_order(letters,target)
                scrambled=''.join(letters[i] for i in order)
                self.assertEqual(sorted(order),list(range(n)))
                self.assertEqual(Counter(scrambled),Counter(target))
                self.assertNotIn(scrambled,forbidden)
                self.assertGreaterEqual(sum(a!=b for a,b in zip(scrambled,target)),(n+1)//2)
        # These have no acceptable anagram, so terminate instead of hanging.
        for target in ('AAA','ABA','ABC'):
            with self.assertRaises(RuntimeError): scramble_order(target,target)
        with self.assertRaises(ValueError): scramble_order('ABCD','ABCE')

    def test_rendered_candidate(self):
        import random
        b=next(b for b in banks() if b['target']=='KITTEN')
        random.seed(42)
        p=generate(b)
        s=render('2027-01-12','Easy',b,p)
        self.assertIn('crossreveal-daily-2027-01-12-save',s)
        self.assertIn("CRDaily.record('2027-01-12',",s)
        self.assertNotIn('2027-01-04',s)
        import re, json
        order=json.loads(re.search(r'let current=0,order=(\[.*?\])',s).group(1))
        grid=validate(p['entries'],p['marks'],p['target'])
        scrambled=''.join(grid[tuple(map(int,p['marks'][i].split(',')))] for i in order)
        target=p['target']
        self.assertNotIn(scrambled,{w[i:]+w[:i] for w in (target,target[::-1]) for i in range(len(w))})
        self.assertGreaterEqual(sum(a!=b for a,b in zip(scrambled,target)),(len(target)+1)//2)

if __name__=='__main__': unittest.main()
