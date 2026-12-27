"""Regression coverage for the themed reserve schedule guard."""
import unittest
from reserve_guard import validate_assignment

class ScheduleGuardTests(unittest.TestCase):
    def test_themed_assignment(self):
        date='2027-01-25'
        validate_assignment([date,None,'Easy','On the Farm'],date,'HORSE')

    def test_invalid_assignments(self):
        date='2027-01-25'
        for row in ([date,None,'Easy'], [date,3,'Easy','On the Farm'],
                    [date,None,'Hard','On the Farm'], [date,None,'Easy',''],
                    [date,None,'Easy','  '], [date,None,'Easy',None],
                    [date,None,'Easy','Horse riding'],
                    [date,None,'Easy','On the Farm','extra']):
            with self.subTest(row=row), self.assertRaises(AssertionError):
                validate_assignment(row,date,'HORSE')
